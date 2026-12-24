# Báo cáo bàn giao Vòng 2 — Antigravity

- **Người thực hiện / Model:** Antigravity (Gemini)
- **Phạm vi file đã tạo:** Chỉ trong `assets/shared/**` và `tools/shared/**`. Không sửa đổi bất kỳ file nào ngoài phạm vi này và không cài thêm thư viện ngoài (100% dùng Blender 5.2.1 local + Python/numpy đi kèm Blender).

---

## 1. Tóm tắt sản phẩm đã bàn giao

### A. 10 khối Kitbash (`assets/shared/kitbash/<id>.glb`)
Tất cả dựng bằng `tools/shared/build_kitbash.py` (dùng `mechkit.Kit` từ `tools/blender/mechkit.py` ở chế độ chỉ đọc, tự bake AO vào `BYTE_COLOR`, 7 tên material chuẩn `primary, primaryAlt, secondary, accent, gold, frame, glow`, mặt gắn ở `z = 0`, mặt trước hướng `+Z`, `Y` lên):

| ID | File | Tam giác | Dung lượng | Kích thước `[X, Y, Z]` |
|---|---|---:|---:|---|
| `armor_plate` | `kitbash/armor_plate.glb` | 1,826 | 49 KB | `0.436 × 0.336 × 0.123` |
| `wedge_fin` | `kitbash/wedge_fin.glb` | 864 | 27 KB | `0.100 × 0.423 × 0.618` |
| `thruster` | `kitbash/thruster.glb` | 2,880 | 82 KB | `0.320 × 0.320 × 0.280` |
| `missile_pod` | `kitbash/missile_pod.glb` | 4,364 | 117 KB | `0.415 × 0.414 × 0.342` |
| `energy_core` | `kitbash/energy_core.glb` | 2,164 | 60 KB | `0.364 × 0.345 × 0.135` |
| `v_antenna` | `kitbash/v_antenna.glb` | 1,428 | 39 KB | `0.722 × 0.294 × 0.090` |
| `twin_cannon` | `kitbash/twin_cannon.glb` | 2,786 | 78 KB | `0.285 × 0.252 × 0.850` |
| `sensor_visor` | `kitbash/sensor_visor.glb` | 1,188 | 34 KB | `0.373 × 0.288 × 0.220` |
| `piston` | `kitbash/piston.glb` | 1,992 | 53 KB | `0.174 × 0.520 × 0.147` |
| `hex_shield` | `kitbash/hex_shield.glb` | 2,388 | 65 KB | `0.538 × 0.760 × 0.153` |

*Lưu ý nhỏ:* `hex_shield` có ngàm gắn ở `z = 0`, hai mép ngoài của cánh khiên uốn cong nhẹ về sau tới `z = -0.009` để ôm cẳng tay tự nhiên.

### B. 6 Props Hangar & Arena (`assets/shared/props/<id>.glb`)
Tất cả dựng bằng `tools/shared/build_props.py`, đặt gốc ở mặt sàn `y = 0`, mọi prop đều **< 8,000 tam giác**:

| ID | File | Tam giác | Dung lượng | Kích thước `[X, Y, Z]` | Kiểm tra ràng buộc |
|---|---|---:|---:|---|---|
| `launch_pad` | `props/launch_pad.glb` | 2,140 | 57 KB | `3.575 × 0.080 × 3.575` | Bán kính tối đa `1.788 <= 1.85`, mặt trên đúng `y = 0.080` |
| `gantry_tower` | `props/gantry_tower.glb` | 4,228 | 112 KB | `0.760 × 6.200 × 1.460` | Cao đúng `6.20` |
| `hangar_crates` | `props/hangar_crates.glb` | 2,628 | 80 KB | `1.462 × 1.030 × 0.927` | `y = 0.0..1.03` |
| `weapon_rack` | `props/weapon_rack.glb` | 3,640 | 96 KB | `1.840 × 2.240 × 0.780` | `y = 0.0..2.24` |
| `arena_cover` | `props/arena_cover.glb` | 3,398 | 100 KB | `2.860 × 2.237 × 1.079` | Cao `2.237` (~2.2) |
| `arena_wall` | `props/arena_wall.glb` | 2,304 | 65 KB | `6.000 × 3.800 × 0.900` | Dài đúng `6.00` (`x ∈ [-3, 3]`) |

### C. 3 Seamless PBR Textures (`assets/shared/textures/`)
Sinh bằng `tools/shared/gen_textures.py` dùng nhiễu tuần hoàn (toroidal fBm) đảm bảo lặp liền mạch 100%:
- `textures/armor_roughness.png`: `512×512`, xám, giá trị trung bình chính xác **`0.7500`**, không có panel line giả.
- `textures/deck_albedo.png`: `1024×1024`, sàn thép công nghiệp 4×4 tấm có vân chống trượt, khe nối, đinh tán góc và dải sọc vàng-đen cũ.
- `textures/deck_roughness.png`: `1024×1024`, khớp 1:1 với `deck_albedo.png`, giá trị trung bình `0.5882`.

### D. Manifest & Công cụ tái tạo
- `assets/shared/manifest.json`: liệt kê đầy đủ đường dẫn, số tam giác, dung lượng và kích thước của toàn bộ 19 asset.
- `tools/shared/gen_textures.py`, `tools/shared/build_kitbash.py`, `tools/shared/build_props.py`, `tools/shared/render_preview.py`.

---

## 2. Kết quả tự kiểm bằng mắt (Visual Verification)
- Đã mở kiểm tra trực tiếp 3 ảnh texture (`armor_roughness.png`, `deck_albedo.png`, `deck_roughness.png`): sạch, sắc nét, khớp 1:1 giữa albedo và roughness.
- Đã render Cycles CPU toàn bộ 10 khối kitbash (`tools/shared/previews/kitbash_sheet.png`) và 6 props (`tools/shared/previews/props_sheet.png`) từ chính file `.glb` xuất ra.
- **Lỗi đã phát hiện và sửa ngay trong lúc render kiểm tra:** Ở bản render đầu tiên, mặt đĩa trong của `launch_pad` bị đen do hai mặt `lathe` chồng khít đồng phẳng (coplanar) tại `y = 0.08`. Đã tách cao độ lớp đế (`y = 0..0.075`), mặt sàn trong (`y = 0.075..0.078`), vòng LED (`y = 0.079`), và các thanh khóa chân + tâm đĩa đúng `y = 0.080`, render lại và xác nhận sạch hoàn toàn.

---

## 3. Những gì chưa kiểm được
- **Chưa kiểm tra trực tiếp trong Three.js app (trình duyệt):** Vì vòng 2 quy ước không sửa `js/app.js` và chưa chạy tích hợp cùng shader `BLOOM_SOURCE` / `hpMats` / triplanar của Claude. Cần Claude kiểm tra nhanh khi gắn vào app:
  1. Màu hiển thị thực tế của 6 props dưới ánh sáng hangar + `ACESFilmicToneMapping` (hiện các prop đang mang material PBR trực tiếp trong GLB, chưa bị thay bằng `hpMats` của mech).
  2. Độ tương phản của `armor_roughness.png` khi áp qua triplanar trên giáp trắng Valkyrie.
  3. Độ khít khi gắn thử 10 khối kitbash lên các socket của 3 mech mới (đặc biệt hướng xoay mặc định của `wedge_fin` và `piston`).
