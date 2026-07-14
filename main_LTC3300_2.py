#!/usr/bin/env python3
import time
import json
import asyncio
import paho.mqtt.client as mqtt
from classes.BMS import BMS

# ==========================================
# Cấu hình MQTT Broker
# LƯU Ý: Thay đổi IP này thành IP của Laptop!
# ==========================================
MQTT_BROKER = "192.168.1.15"  
MQTT_PORT = 1883
MQTT_TOPIC_TELEMETRY = "bms/telemetry"

def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print(f"[MQTT] Đã kết nối thành công tới Broker {MQTT_BROKER}")
    else:
        print(f"[MQTT] Lỗi kết nối, mã lỗi: {rc}")

def setup_mqtt():
    client = mqtt.Client()
    client.on_connect = on_connect
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        client.loop_start()  # Chạy background thread tự động xử lý mạng (ping, reconnect)
        return client
    except Exception as e:
        print(f"[ERROR] Không thể khởi tạo kết nối MQTT: {e}")
        return None

async def main():
    print("="*40)
    print("   BMS LTC3300-2 REAL HARDWARE STARTING  ")
    print("="*40)
    print(f"MQTT Target: {MQTT_BROKER}:{MQTT_PORT} | Topic: {MQTT_TOPIC_TELEMETRY}")

    # Khởi tạo MQTT Client
    mqtt_client = setup_mqtt()

    # Initialize Real BMS Hardware
    # 1 Board = 6 cells (1x LTC3300-2 by default)
    bms = BMS(1, period=100)
    counter = 2

    # Assuming LTC3300-2 is hardwired to address 00000 (0)
    # If multiple boards/ICs, this can be handled via loop
    IC_ADDRESS = 0

    while True:
        # Renew Balance State
        if bms.balancing:
            bms.start_balancing(ic_address=IC_ADDRESS)
        
        bms.measure_ambient_temp()
        
        # Renew Balance State
        if bms.balancing:
            bms.start_balancing(ic_address=IC_ADDRESS)
            
        bms.temp_mon()
        
        # Renew Balance State
        if bms.balancing:
            bms.start_balancing(ic_address=IC_ADDRESS)
            
        if counter == 2:
            # Pause balancing temporarily for accurate voltage measurement 
            # (measure_voltages used to pause it internally, now we do it cleanly)
            if bms.balancing:
                bms.pause_balancing(ic_address=IC_ADDRESS)
                
            bms.measure_voltages()
            
            if bms.balancing:
                bms.start_balancing(ic_address=IC_ADDRESS)
            counter = 0
        else:
            counter += 1

        # Balancing check
        balancing_active = bms.ambient_temp_ok and bms.cells_not_oh and bms.cells_not_ov and bms.cells_not_uv
        if balancing_active:
            bms.det_balancing_cmd()  # Calculates balance_cmd based on latest voltages
            bms.write_balance_cmd(bms.balance_cmd, ic_address=IC_ADDRESS) # Push command
            bms.start_balancing(ic_address=IC_ADDRESS) # Start flyback
            bms.balancing = True
            bms.get_state()
            if not bms.running:
                bms.start()
        else:
            bms.pause_balancing(ic_address=IC_ADDRESS)
            bms.balancing = False
            bms.get_state()
            if bms.running:
                bms.stop()

        # Telemetry payload
        payload = {
            "timestamp": int(time.time()),
            "temp": round(bms.ambient_temp, 1) if bms.ambient_temp != -274 else 0,
            "voltages": [round(v, 3) for v in bms.voltages],
            "balancing": int(bms.balancing),
            "balancecmd": str(bms.balance_cmd)
        }

        # MQTT Transmission
        if mqtt_client is not None:
            mqtt_client.publish(MQTT_TOPIC_TELEMETRY, json.dumps(payload))
        
        avg_v = sum(payload['voltages'])/6 if len(payload['voltages'])>0 else 0
        print(f"[MQTT] Đã gửi dữ liệu | TS: {payload['timestamp']} | AvgV: {avg_v:.3f}V | Bal: {bms.balancing}")
        await asyncio.sleep(1)

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nHardware Script Stopped.")
