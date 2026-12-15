# BODY LAB — Production Deployment Guide (TH / EN)

คู่มือการนำแอปพลิเคชัน **BODY LAB — Body Measurement & Pattern Assistant** ขึ้นใช้งานจริงบน **GitHub + Netlify + Firebase Spark Plan**

---

## 1. เตรียมความพร้อมก่อน Push ขึ้น GitHub / Pre-Push Check

- ตรวจสอบว่าไฟล์ `.env`, `.env.local` และ `dist/` ถูกยกเว้นใน `.gitignore` แล้ว (ห้าม commit ค่า API Key จริง)
- ไฟล์ `.env.example` มีเฉพาะชื่อตัวแปรอ้างอิงสำหรับปลายทาง AI ภายในมหาวิทยาลัยกรุงเทพ (`VITE_BU_API_KEY`, `VITE_BU_BASE_URL`, `VITE_BU_MODEL`)
- คำสั่งตรวจสอบโค้ดและบิลด์ในเครื่อง:
  ```bash
  npm run lint
  npm run build
  ```

### Push โปรเจกต์ขึ้น GitHub / Push to GitHub

```bash
git init
git add .
git commit -m "chore: ready BODY LAB production deployment"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

---

## 2. Deploy ขึ้น Netlify / Connect Repository to Netlify

1. เข้าสู่ [Netlify](https://app.netlify.com/) → **Add new site** → **Import an existing project** → เลือก **GitHub** และเลือก repository ของ **BODY LAB**
2. ตั้งค่า Build Settings (Netlify จะอ่านจาก `netlify.toml` ให้อัตโนมัติ):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. ตั้งค่า **Environment Variables** ที่ **Site configuration → Environment variables**:
   | Key | Value |
   | --- | --- |
   | `VITE_BU_API_KEY` | `<your_bu_api_key>` |
   | `VITE_BU_BASE_URL` | `https://model.bu.ac.th/v1` |
   | `VITE_BU_MODEL` | `bu-nai/gemma-4-31b-it` |
4. กด **Deploy site**

> **SPA Routing & Security Headers:** โปรเจกต์มีทั้ง `netlify.toml` และ `public/_redirects` (`/* /index.html 200`) เพื่อให้การเปิดลิงก์ตรงหรือการสแกน QR Code ไปที่ `/share/:shareId`, `/review/:submissionId`, `/measure`, `/pattern-preview` และ `/collaboration` และรีเฟรชหน้าเว็บไม่เกิด 404 Not Found พร้อม Security Headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`)

---

## 3. เพิ่มโดเมนใน Firebase Authorized Domains (สำคัญมาก!)

เพื่อให้ **Google Sign-In** ทำงานได้บนโดเมนจริงของ Netlify:

1. เปิด [Firebase Console](https://console.firebase.google.com/) และเลือกโปรเจกต์ `gen-lang-client-0717026350`
2. ไปที่ **Authentication → Settings → Authorized domains**
3. กด **Add domain** แล้วเพิ่มโดเมนจริงของคุณ เช่น:
   - `<your-site-name>.netlify.app`
   - (และโดเมนส่วนตัว หากมี เช่น `bodylab.yourdomain.com`)
4. กด **Add** เพื่อบันทึก

> หากไม่เพิ่มโดเมนใน Authorized domains การเข้าสู่ระบบด้วย Google บน Netlify จะขึ้นข้อผิดพลาด `auth/unauthorized-domain`

---

## 4. ตรวจสอบกฎความปลอดภัย Firestore / Firestore Rules

หากมีการปรับปรุงกฎในอนาคต สามารถตรวจสอบและ deploy กฎได้ด้วย:

```bash
npx eslint firestore.rules
firebase deploy --only firestore:rules
```

โครงสร้างความปลอดภัยปัจจุบัน (Spark Plan):
- `/users/{userId}` — เฉพาะเจ้าของที่ยืนยันอีเมลแล้ว (`allow list: if false`)
- `/users/{userId}/profiles/{profileId}` — เฉพาะเจ้าของเท่านั้น
- `/shared_patterns/{shareId}` — อ่านรายเอกสารได้ผ่าน `shareId` แบบสุ่มเท่านั้นเมื่อยังไม่หมดอายุและไม่ถูกยกเลิก
- `/submissions/{submissionId}` — ต้องเข้าสู่ระบบด้วย Google ที่ยืนยันแล้ว และห้ามนักศึกษาอนุมัติงานตัวเอง (`studentUid != request.auth.uid`)

---

## 5. รายการตรวจสอบหลัง Deploy / Post-Deploy Smoke Test

- [ ] เปิดหน้า `/` แล้วสลับไป `/profiles`, `/measure`, `/pattern-preview`, `/collaboration`, `/settings`
- [ ] รีเฟรชหน้าเบราว์เซอร์ที่ `/pattern-preview` และ `/share/test-id` ต้องไม่ขึ้น Netlify 404
- [ ] เปิดหน้า `/nonexistent-route` ต้องแสดงหน้า 404 ของ BODY LAB พร้อมปุ่มกลับสู่หน้าหลัก
- [ ] ทดสอบเข้าสู่ระบบด้วย Google บนโดเมน `*.netlify.app`
- [ ] ทดสอบสร้างโปรไฟล์ บันทึกสัดส่วน ปรับ Ease และพิมพ์ A4 PDF (`@media print`)
- [ ] ทดสอบสร้างลิงก์แชร์ QR Code และทดสอบการส่งงาน–ตรวจอนุมัติจริงด้วยบัญชี Google 2 บัญชี (นักศึกษาและอาจารย์)
