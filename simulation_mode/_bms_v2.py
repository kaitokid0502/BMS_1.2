#!/usr/bin/env python3
import time
import json
import random
import urllib.request
import os
import paho.mqtt.client as mqtt

# ==========================================
# Cau hinh MQTT
# ==========================================
MQTT_BROKER = os.environ.get("MQTT_BROKER", "localhost")
MQTT_PORT = int(os.environ.get("MQTT_PORT", 1883))
MQTT_TOPIC = os.environ.get("MQTT_TOPIC", "bms/telemetry")
MQTT_USERNAME = os.environ.get("MQTT_USERNAME", "")
MQTT_PASSWORD = os.environ.get("MQTT_PASSWORD", "")

# ==========================================
# Hang so vat ly - State Machine Scheduler
# ==========================================
# TIME_WARP_FACTOR = 1  : moi tick 1 giay thuc = 1 giay vat ly (chinh xac 100%)
# TIME_WARP_FACTOR = 100: moi tick 1 giay thuc = 100 giay vat ly (demo nhanh x100)
TIME_WARP_FACTOR = 1

CELL_CAPACITY_AH     = 3.0   # Dung luong moi cell (Ah)
SOC_UPPER            = 0.90  # Nguong dung sac (90% SOC)
SOC_LOWER            = 0.10  # Nguong dung xa  (10% SOC)
CHARGE_CURRENT_A     = 1.0   # Dong sac (A)
DISCHARGE_CURRENT_A  = 3.0   # Dong xa  (A)
IDLE_DURATION_S      = 10    # Thoi gian nghi (giay thuc)

# --- Tinh toan thoi luong thuc te cua moi pha ---
# delta_SOC = SOC_UPPER - SOC_LOWER = 0.90 - 0.10 = 0.80
# Q = C * delta_SOC = 3.0 Ah * 0.80 = 2.4 Ah
#
# Sac  (1A): t = Q / I = 2.4 / 1.0 = 2.4 h = 8640 giay thuc
# Xa   (3A): t = Q / I = 2.4 / 3.0 = 0.8 h = 2880 giay thuc
#
# Voi TIME_WARP_FACTOR = 1: thoi luong tich = thoi luong vat ly / 1 = chinh xac
_delta_soc = SOC_UPPER - SOC_LOWER
CHARGE_DURATION_S    = int(CELL_CAPACITY_AH * _delta_soc / CHARGE_CURRENT_A    * 3600 / TIME_WARP_FACTOR)
DISCHARGE_DURATION_S = int(CELL_CAPACITY_AH * _delta_soc / DISCHARGE_CURRENT_A * 3600 / TIME_WARP_FACTOR)


# ==========================================
# Lay nhiet do moi truong thuc te
# ==========================================
def get_real_temperature():
    try:
        req = urllib.request.urlopen("http://wttr.in/Ho_Chi_Minh?format=%t", timeout=3)
        temp_str = req.read().decode("utf-8").strip()
        temp_val = float("".join(c for c in temp_str if c.isdigit() or c in (".", "-")))
        print(f"[*] Fetched real ambient temperature: {temp_val} deg C")
        return temp_val
    except Exception as e:
        print(f"[!] Could not fetch real weather ({e}). Using 30.0 deg C default.")
        return 30.0


# ==========================================
# Mo hinh Cell Li-ion don gian
# ==========================================
class CellModel:
    def __init__(self, cell_id, initial_soc=0.5):
        self.cell_id = cell_id
        # Dung luong thuc te co the xich do chut it (phan tan san xuat)
        self.capacity_ah = CELL_CAPACITY_AH * random.uniform(0.95, 1.05)
        self.soc = max(0.0, min(1.0, initial_soc))
        # Noi tro (Ohm) - moi cell xich do nhe
        self.r_ir = 0.02 * random.uniform(0.9, 1.1)
        self.voltage = self._ocv()

    def _ocv(self):
        """OCV-SOC piecewise linear (Li-ion):
        SOC 1.0 -> 4.2V | 0.8 -> 4.0V | 0.2 -> 3.5V | 0.0 -> 3.0V
        """
        s = max(0.0, min(1.0, self.soc))
        if s > 0.8:
            return 4.0 + (s - 0.8) * (0.2 / 0.2)
        elif s > 0.2:
            return 3.5 + (s - 0.2) * (0.5 / 0.6)
        else:
            return 3.0 + s * (0.5 / 0.2)

    def apply_current(self, current_a, dt_seconds):
        """
        Ap dung dong dien trong dt_seconds (giay vat ly).
        current_a > 0: Sac -> SOC tang
        current_a < 0: Xa  -> SOC giam
        """
        delta_ah = (current_a * dt_seconds) / 3600.0
        self.soc += delta_ah / self.capacity_ah
        self.soc = max(0.0, min(1.0, self.soc))
        # V = OCV + I*R + nhieu do luong
        noise = random.uniform(-0.002, 0.002)
        self.voltage = self._ocv() + (current_a * self.r_ir) + noise


# ==========================================
# Mo hinh Pin Pack (6 cell)
# ==========================================
class BatteryPack:
    def __init__(self):
        # Khoi tao 6 cell gan muc SOC_LOWER, moi cell xich do chut it
        self.cells = [
            CellModel(i, initial_soc=SOC_LOWER + random.uniform(0.0, 0.05))
            for i in range(6)
        ]
        self.ambient_temp = get_real_temperature()
        self.pack_temp    = self.ambient_temp
        self.balancing_active = 0
        self.balance_cmd  = "Idle"
        self.state        = "IDLE"
        self.current_a    = 0.0

    def get_voltages(self):
        return [c.voltage for c in self.cells]

    def update(self, dt_seconds):
        """
        Cap nhat vat ly cho mot buoc.
        dt_seconds = 1s thuc * TIME_WARP_FACTOR (giay vat ly).
        """
        # 1. Ap dung dong dien len tung cell
        for cell in self.cells:
            cell.apply_current(self.current_a, dt_seconds)

        # 2. Active Balancing emulation (LTC3300-2)
        avg_v = sum(c.voltage for c in self.cells) / len(self.cells)
        high_cells = [i for i, c in enumerate(self.cells) if c.voltage - avg_v > 0.015]
        low_cells  = [i for i, c in enumerate(self.cells) if avg_v - c.voltage > 0.015]

        if high_cells and low_cells:
            self.balancing_active = 1
            self.balance_cmd = f"Bal: H{high_cells} L{low_cells}"
            bal_current = 1.0
            efficiency  = 0.90
            for hc in high_cells:
                self.cells[hc].apply_current(-bal_current, dt_seconds)
            for lc in low_cells:
                dist_i = (bal_current * efficiency * len(high_cells)) / len(low_cells)
                self.cells[lc].apply_current(dist_i, dt_seconds)
        else:
            self.balancing_active = 0
            self.balance_cmd = "Idle"

        # 3. Nhiet do: I^2*R + lam mat tu nhien
        power_w = (self.current_a ** 2) * sum(c.r_ir for c in self.cells)
        if self.balancing_active:
            power_w += 5.0  # Cong suat cân bằng toa them nhiet
        heating  = power_w * 0.01 * dt_seconds
        cooling  = (self.pack_temp - self.ambient_temp) * 0.05 * dt_seconds
        self.pack_temp += heating - cooling
        self.pack_temp = max(self.ambient_temp, self.pack_temp)


# ==========================================
# MQTT callbacks
# ==========================================
def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print(f"[*] Connected to MQTT Broker at {MQTT_BROKER}")
    else:
        print(f"[!] Connection failed, error code: {rc}")


# ==========================================
# Ham chinh
# ==========================================
def _bms_v2():
    client = mqtt.Client(client_id="BMS_v2_0")
    if MQTT_USERNAME and MQTT_PASSWORD:
        client.username_pw_set(MQTT_USERNAME, MQTT_PASSWORD)
    
    # If connecting to Cloud MQTT (e.g. HiveMQ) on port 8883, TLS is required
    if MQTT_PORT == 8883:
        client.tls_set()

    client.on_connect = on_connect
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        client.loop_start()
    except Exception as e:
        print(f"[ERROR] Cannot connect to MQTT Broker: {e}")
        return

    # In thong tin cau hinh
    print("=" * 65)
    print("   BMS 6-CELL DIGITAL TWIN (v2 - REAL-TIME PHYSICS) ")
    print(f"   TIME_WARP_FACTOR  = {TIME_WARP_FACTOR}  (1 = 100% chinh xac vat ly)")
    print(f"   IDLE              : {IDLE_DURATION_S}s")
    print(f"   CHARGE  @ {CHARGE_CURRENT_A}A    : {CHARGE_DURATION_S}s = {CHARGE_DURATION_S/3600:.2f}h")
    print(f"   DISCHARGE @ {DISCHARGE_CURRENT_A}A  : {DISCHARGE_DURATION_S}s = {DISCHARGE_DURATION_S/3600:.2f}h")
    total_cycle = 2 * IDLE_DURATION_S + CHARGE_DURATION_S + DISCHARGE_DURATION_S
    print(f"   Chu ky toan bo    : {total_cycle}s = {total_cycle/3600:.2f}h")
    print("=" * 65)

    pack = BatteryPack()

    # -------------------------------------------------------
    # State machine: (ten_state, dong_dien_A, thoi_luong_s_thuc)
    # -------------------------------------------------------
    states = [
        ("IDLE",       0.0,                  IDLE_DURATION_S),
        ("CHARGE",    +CHARGE_CURRENT_A,     CHARGE_DURATION_S),
        ("IDLE",       0.0,                  IDLE_DURATION_S),
        ("DISCHARGE", -DISCHARGE_CURRENT_A,  DISCHARGE_DURATION_S),
    ]

    try:
        state_idx   = 0
        state_timer = 0  # dem giay THUC TE trong state hien tai

        while True:
            tick_start = time.time()

            # --- Lay trang thai hien tai ---
            current_state, target_current, duration_s = states[state_idx]
            pack.state    = current_state
            pack.current_a = target_current

            # --- Dem thoi gian va chuyen trang thai ---
            state_timer += 1
            if state_timer >= duration_s:
                state_timer = 0
                next_idx = (state_idx + 1) % len(states)
                print(f"\n[STATE] -------> CHUYEN TRANG THAI: {states[next_idx][0]} <-------")
                print(f"         Ly do : Het {duration_s}s ({duration_s/3600:.2f}h) trong [{current_state}]")
                state_idx = next_idx

            # --- Vat ly update ---
            # dt_seconds vat ly = 1 giay thuc * TIME_WARP_FACTOR
            pack.update(dt_seconds=1.0 * TIME_WARP_FACTOR)

            # --- Dong goi MQTT payload ---
            voltages = pack.get_voltages()
            payload = {
                "timestamp": int(time.time()),
                "temp":      round(pack.pack_temp, 1),
                "voltages":  [round(v, 3) for v in voltages],
                "balancing": pack.balancing_active,
                "balancecmd": pack.balance_cmd,
            }
            client.publish(MQTT_TOPIC, json.dumps(payload))

            # --- In log ---
            avg_v   = sum(voltages) / 6
            soc_avg = sum(c.soc for c in pack.cells) / 6 * 100
            remain  = duration_s - state_timer
            print(
                f"[{pack.state[:4]}] "
                f"SOC:{soc_avg:5.1f}% | "
                f"AvgV:{avg_v:5.3f}V | "
                f"I:{pack.current_a:+5.1f}A | "
                f"T:{pack.pack_temp:4.1f}C | "
                f"Bal:{pack.balancing_active} | "
                f"Con lai:{remain}s ({remain/3600:.3f}h)"
            )

            # Giu 1 tick = 1 giay thuc
            elapsed = time.time() - tick_start
            time.sleep(max(0.0, 1.0 - elapsed))

    except KeyboardInterrupt:
        print("\n[*] System stopped .")
    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    _bms_v2()
