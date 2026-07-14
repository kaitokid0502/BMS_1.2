#!/usr/bin/env python3

"""BMS Update Logic for LTC3300-2 Support"""

class BMS_LTC3300_2_Update:
    """Example of updated methods for LTC3300-2 Migration."""

    # Updated command builder for LTC3300-2
    def build_command_byte(self, address, cmd_bits):
        """Constructs the command byte with a 5-bit address.
        
        Args:
            address (int): 5-bit hardware address (0-31).
            cmd_bits (int): 3-bit command (WBC, RBC, RBS, EBC).
            
        Returns:
            int: The 8-bit command byte.
        """
        # LTC3300-2 Format: [A4 A3 A2 A1 A0 | C2 C1 C0]
        return ((address & 0x1F) << 3) | (cmd_bits & 0x07)

    def write_balance_cmd_addressed(self, bms_ref, balance_data, ic_address=0):
        """Modified write_balance_cmd that accepts an IC address.
        
        Args:
            bms_ref: Reference to the main BMS object.
            balance_data (int): The 12-bit balancer control word.
            ic_address (int): The 5-bit address of the target LTC3300-2.
        """
        # _WBC (Write Balance Command) = 0b000
        balance_cmd = self.build_command_byte(ic_address, 0b000)
        
        # Call the existing SPI transaction logic with the new command
        # Note: self.spi in BMS.py will need to handle this new balance_cmd
        bms_ref.spi(3, bms_ref.boards, balance_cmd, balance_data, parity=True, crc=True)

    def execute_balance_addressed(self, bms_ref, ic_address=0):
        """Starts balancing for a specific IC by its address.
        
        Args:
            ic_address (int): 5-bit hardware address.
        """
        # _EBC (Execute Balance Command) = 0b110
        balance_cmd = self.build_command_byte(ic_address, 0b110)
        
        # Call existing SPI Logic (1-byte command transaction)
        bms_ref.spi(1, bms_ref.boards, balance_cmd, parity=True)

    def scan_ltc3300_addresses(self, bms_ref):
        """Scans all 32 possible hardware addresses to find connected LTC3300-2 ICs.
        
        Args:
            bms_ref: Reference to the main BMS object (must handle SPI RX).
            
        Returns:
            list: A list of active addresses found.
        """
        active_addresses = []
        cmd_bits = 0b010  # _RBS (Read Balance Status)
        
        print("Bắt đầu quét địa chỉ phần cứng LTC3300-2...")
        for address in range(32):
            balance_cmd = self.build_command_byte(address, cmd_bits)
            
            # Gửi lệnh đọc và nhận phản hồi.
            # Ghi chú: bms_ref.spi() cần được cấu hình để trả về mảng dữ liệu (SPI RX).
            try:
                response = bms_ref.spi(1, bms_ref.boards, balance_cmd, parity=True)
                
                # Nếu có phản hồi hợp lệ (bus không bị thả nổi 0xFF/0x00)
                # Giả định response là 1 mảng bytes. Tuỳ logic spi() thực tế mà cần điều chỉnh.
                if response is not None and isinstance(response, (list, tuple)) and any(r not in (0xFF, 0x00) for r in response):
                    print(f"[+] Đã tìm thấy LTC3300-2 tại địa chỉ: {address} (0x{address:02X})")
                    active_addresses.append(address)
            except Exception:
                # Bỏ qua lỗi kết nối ở các địa chỉ không tồn tại IC
                pass
                
        if not active_addresses:
            print("[-] Không tìm thấy LTC3300-2 nào trên bus SPI.")
        else:
            print(f"Hoàn thành quét. Tổng số IC tìm thấy: {len(active_addresses)}")
            
        return active_addresses

print("LTC3300-2 Addressing Logic Ready for Integration.")
