# สงขลาก้องเมือง

เว็บเดินฟังเมืองเก่าสงขลา: แผนที่ ดนตรีประจำอาคาร และ AR ที่ยึดกับป้าย QR
เปิดใช้งาน: https://mengtists.github.io/songkhla-walk/

| ต้องการแก้ | ไฟล์ |
|---|---|
| ข้อความ พิกัด จุดที่มีป้าย QR ค่าห้องสะท้อน | `data.js` |
| เปลี่ยนเพลงเป็นงานบันทึกจริง (64 วินาที เผื่อหัวท้ายข้างละ 0.1 วินาที) | `audio/ID-music.mp3`, `audio/ID-city.mp3` |
| โมเดล 3D (ถ้าแก้รูปทรง ไฟล์เงา `ao/` จะถูกข้ามจนกว่าจะคำนวณใหม่) | `scenes.js` |
| พิมพ์ป้าย QR | `signs.html` |

ใช้ [three.js](https://threejs.org) (MIT), [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) เสียงเดโมเล่นด้วย FluidR3 GM SoundFont (MIT)

## เสียงบรรยาย
`audio/ID-voice.mp3` เป็นเสียงสังเคราะห์ชั่วคราว สร้างด้วยโมเดล Meta MMS-TTS ภาษาไทย (สัญญาอนุญาต CC BY-NC 4.0 ใช้เชิงพาณิชย์ไม่ได้) เปลี่ยนเป็นเสียงคนอ่านจริงได้โดยวางไฟล์ชื่อเดิมทับ

## สไตล์ภาพและแผนที่
โมเดลใช้สีเรียบด้าน (ชุดสี `C` และ `PAL` ใน scenes.js) ไม่มีภาพลายผิว
`img/map.webp` เรนเดอร์จาก STREETS, MAPB (data.js), blocks.js และโมเดลใน scenes.js ถ้าย้ายอาคารหรือแก้ถนนต้องเรนเดอร์ใหม่

## โครงสร้างการโหลด (v52)
`index.html` โหลด `data audio ar nav turn` พร้อมกันและลองซ้ำหนึ่งครั้งถ้าไฟล์ใดมาไม่ถึง จากนั้นจึงเริ่ม `app.js` ส่วน `three.js scenes blocks` โหลดเมื่อเปิดภาพ 3 มิติ และ `landing` เมื่อเปิดผังเสียง
เปลี่ยนไฟล์ใดให้เพิ่มเลขเวอร์ชันใน `window.V` ลิงก์ preload ใน `index.html`, `?v=` ใน `app.js` และ `v.txt` ให้ตรงกัน
หน้าทีมผลิต (วัดพิกัด ทำป้าย ทดสอบ GPS): เปิดเว็บด้วย `?team`
ระบบดีไซน์อยู่ในบล็อก `<style id="ui">` ท้าย `index.html` แผนต่อยอดอยู่ใน `ROADMAP.md`
