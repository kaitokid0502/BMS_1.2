#!/usr/bin/env python3
import paho.mqtt.client as mqtt
import json
import datetime
import os

# ==========================================
# Cấu hình MQTT Logger (Chạy trên Laptop)
# ==========================================
MQTT_BROKER = "localhost"  # Chạy script này trên cùng máy cài Mosquitto
MQTT_PORT = 1883
MQTT_TOPIC = "bms/telemetry"
LOG_DIR = "logs"

def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print(f"[*] Đã kết nối thành công tới Broker {MQTT_BROKER}")
        print(f"[*] Đang lắng nghe dữ liệu từ Topic: '{MQTT_TOPIC}'...")
        client.subscribe(MQTT_TOPIC)
    else:
        print(f"[!] Lỗi kết nối, mã lỗi: {rc}")

def on_message(client, userdata, msg):
    try:
        # Giải mã gói tin JSON từ RPi gửi lên
        payload = json.loads(msg.payload.decode())
        
        # In ra màn hình để giám sát
        now_str = datetime.datetime.now().strftime('%H:%M:%S')
        avg_v = sum(payload.get('voltages', [])) / 6 if payload.get('voltages') else 0
        print(f"[{now_str}] Dữ liệu nhận được | Nhiệt độ: {payload.get('temp')}C | Điện áp TB: {avg_v:.3f}V | Cân bằng: {payload.get('balancing')}")
        
        # Lưu vào file JSON (đóng vai trò thay thế database MySQL)
        # Định dạng JSONL (JSON Lines) mỗi dòng là 1 Record
        date_str = datetime.datetime.now().strftime("%Y_%m_%d")
        filename = os.path.join(LOG_DIR, f"bms_log_{date_str}.jsonl")
        
        with open(filename, "a", encoding="utf-8") as f:
            f.write(json.dumps(payload) + "\n")
            
    except Exception as e:
        print(f"[!] Lỗi khi xử lý tin nhắn: {e}")

if __name__ == "__main__":
    print("="*40)
    print("      BMS MQTT LOGGER SERVICE      ")
    print("="*40)
    
    # Tạo thư mục chứa file log nếu chưa có
    if not os.path.exists(LOG_DIR):
        os.makedirs(LOG_DIR)
        print(f"[*] Đã tạo thư mục lưu trữ: {LOG_DIR}")
        
    client = mqtt.Client()
    client.on_connect = on_connect
    client.on_message = on_message
    
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        # Bắt đầu vòng lặp vô hạn chờ dữ liệu (Blocking call)
        client.loop_forever()
    except KeyboardInterrupt:
        print("\n[!] Đã dừng Logger theo yêu cầu người dùng.")
    except Exception as e:
        print(f"[!] Lỗi khởi động dịch vụ: {e}")
