import type { AppLanguage, GarmentCategory, MeasurementStepScaffold, AnnotationSlot } from '../types';

export interface Translations {
  nav: {
    ariaDesktop: string;
    ariaMobile: string;
    dashboard: string;
    profiles: string;
    measure: string;
    patternPreview: string;
    collaboration: string;
    settings: string;
    shortDashboard: string;
    shortProfiles: string;
    shortMeasure: string;
    shortPattern: string;
    shortCollaboration: string;
    shortSettings: string;
    startMeasure: string;
    sidebarFooterTitle: string;
    sidebarFooterSub: string;
    signInShort: string;
    signInGoogle: string;
    signOut: string;
  };
  dashboard: {
    tagline: string;
    welcomeDesc: string;
    startMeasure: string;
    createProfile: string;
    ribbonMode: string;
    ribbonUnit: string;
    ribbonDate: string;
    dateBE: string;
    dateAD: string;
    ribbonCategories: string;
    summaryTitle: string;
    summaryNote: string;
    statProfilesLabel: string;
    statProfilesHint: string;
    statSessionsLabel: string;
    statSessionsHint: string;
    statCategoriesLabel: string;
    categoriesTitle: string;
    viewPatternPreview: string;
    stepScaffoldSuffix: string;
    recentTitle: string;
    viewAll: string;
    emptyTitle: string;
    emptyDesc: string;
    openProfilesBtn: string;
  };
  profiles: {
    meta: string;
    title: string;
    subtitle: string;
    addBtn: string;
    searchPlaceholder: string;
    searchAria: string;
    colName: string;
    colLastDate: string;
    colStatus: string;
    colAction: string;
    statusMeasured: string;
    statusUnmeasured: string;
    measureAction: string;
    editAction: string;
    deleteAction: string;
    catWomen: string;
    catMen: string;
    catDressForm: string;
    catOther: string;
    loadingLabel: string;
    unauthTitle: string;
    unauthDesc: string;
    unauthSignInBtn: string;
    emptySearchTitle: (q: string) => string;
    emptyTitle: string;
    emptySearchDesc: string;
    emptyDesc: string;
    clearSearch: string;
    createFirstBtn: string;
    createModalTitle: string;
    editModalTitle: string;
    closeAria: string;
    fieldName: string;
    fieldNamePlaceholder: string;
    fieldNameRequired: string;
    fieldCategory: string;
    fieldNote: string;
    fieldNotePlaceholder: string;
    cancelBtn: string;
    saveBtn: string;
    savingBtn: string;
    deleteTitle: string;
    deleteDesc: (name: string) => string;
    deleteConfirmBtn: string;
    deletingBtn: string;
    errorLoad: string;
    errorSave: string;
    errorDelete: string;
    dismissLabel: string;
  };
  measure: {
    meta: string;
    title: string;
    subtitle: string;
    categoryAria: string;
    unitLabel: string;
    unitAria: string;
    progressAria: string;
    stepPrefix: string;
    optional: string;
    instructionHeading: string;
    inputLabel: (unit: string) => string;
    unitScaffoldNote: string;
    prevBtn: string;
    nextBtn: string;
    guideTitle: string;
    guidePlaceholder: string;
    guideCurrentLabel: string;
    guideAriaPrefix: string;
  };
  pattern: {
    meta: string;
    title: string;
    subtitle: string;
    exportBtn: string;
    exportNotice: string;
    acknowledgeBtn: string;
    categoryAria: string;
    sideAria: string;
    sideFront: string;
    sideBack: string;
    sideFrontEn: string;
    sideBackEn: string;
    unitPrefix: string;
    canvasTitle: (catLabel: string, sideLabel: string) => string;
    canvasDesc: string;
    canvasScaleNote: string;
    canvasExportNote: string;
    annotationsTitle: string;
    annotationsSubtitle: string;
    disclaimer: string;
  };
  settings: {
    meta: string;
    title: string;
    subtitle: string;
    unitTitle: string;
    unitDesc: string;
    unitAria: string;
    unitCm: string;
    unitInch: string;
    langTitle: string;
    langDesc: string;
    langAria: string;
    langTh: string;
    langEn: string;
    dateTitle: string;
    dateDesc: string;
    datePreviewLabel: string;
    dateAria: string;
    dateBE: string;
    dateAD: string;
    accountTitle: string;
    accountDesc: string;
    signInBtn: string;
    signOutBtn: string;
    signedInAs: string;
    syncSavedNote: string;
    syncingNote: string;
    notSignedInTitle: string;
    notSignedInDesc: string;
    authLoading: string;
    unverifiedEmailNote: string;
    prefsErrorTitle: string;
    authErrorTitle: string;
    dismissLabel: string;
  };
  garments: Record<
    GarmentCategory,
    {
      label: string;
      secondaryLabel: string;
      shortDesc: string;
    }
  >;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  th: {
    nav: {
      ariaDesktop: 'เมนูหลัก',
      ariaMobile: 'เมนูหลักมือถือ',
      dashboard: 'หน้าหลัก',
      profiles: 'โปรไฟล์สัดส่วน',
      measure: 'วัดตัว',
      patternPreview: 'Pattern Preview',
      collaboration: 'ส่งงาน / ตรวจงาน',
      settings: 'ตั้งค่า',
      shortDashboard: 'หน้าหลัก',
      shortProfiles: 'โปรไฟล์',
      shortMeasure: 'วัดตัว',
      shortPattern: 'Pattern',
      shortCollaboration: 'ส่งงาน',
      shortSettings: 'ตั้งค่า',
      startMeasure: 'เริ่มวัดตัว',
      sidebarFooterTitle: 'Body Measurement & Pattern',
      sidebarFooterSub: 'BODY LAB · Module 2',
      signInShort: 'เข้าสู่ระบบ',
      signInGoogle: 'เข้าสู่ระบบด้วย Google',
      signOut: 'ออกจากระบบ',
    },
    dashboard: {
      tagline: 'Body Measurement & Pattern Assistant',
      welcomeDesc:
        'ยินดีต้อนรับสู่สตูดิโอช่วยบันทึกสัดส่วนร่างกายและเตรียมแพทเทิร์นเบื้องต้น ออกแบบสำหรับนักศึกษาแฟชั่นและผู้ใช้งานทั่วไปที่ต้องการความชัดเจนและแม่นยำ',
      startMeasure: 'เริ่มวัดตัว',
      createProfile: 'สร้างโปรไฟล์ใหม่',
      ribbonMode: 'โหมดโครงสร้างพื้นฐาน',
      ribbonUnit: 'หน่วยปัจจุบัน',
      ribbonDate: 'รูปแบบวันที่',
      dateBE: 'พ.ศ. (B.E.)',
      dateAD: 'ค.ศ. (A.D.)',
      ribbonCategories: 'เสื้อ / กางเกง / กระโปรง',
      summaryTitle: 'สรุปภาพรวมการบันทึก',
      summaryNote: 'ซิงก์แบบเรียลไทม์จากโปรไฟล์ของคุณ',
      statProfilesLabel: 'โปรไฟล์ทั้งหมด',
      statProfilesHint: 'ยังไม่มีข้อมูลที่บันทึก',
      statSessionsLabel: 'โปรไฟล์ที่วัดตัวแล้ว',
      statSessionsHint: 'พร้อมใช้สำหรับ Pattern Preview',
      statCategoriesLabel: 'หมวดหมู่เสื้อผ้า',
      categoriesTitle: 'เลือกหมวดหมู่เสื้อผ้า',
      viewPatternPreview: 'ดู Pattern Preview',
      stepScaffoldSuffix: 'จุดวัด',
      recentTitle: 'โปรไฟล์สัดส่วนล่าสุด',
      viewAll: 'ดูทั้งหมด',
      emptyTitle: 'ยังไม่มีโปรไฟล์สัดส่วน',
      emptyDesc:
        'Module 1 แสดงเฉพาะสถานะว่างเพื่อหลีกเลี่ยงข้อมูลจำลอง ระบบสร้างและจัดเก็บโปรไฟล์จริงจะเชื่อมต่อใน Module 3',
      openProfilesBtn: 'เปิดหน้าโปรไฟล์สัดส่วน',
    },
    profiles: {
      meta: 'Personal Database · Module 3',
      title: 'โปรไฟล์สัดส่วน',
      subtitle: 'สร้าง แก้ไข ค้นหา และลบรายชื่อบุคคล นางแบบ หรือหุ่นมาตรฐานสำหรับงานแพทเทิร์น',
      addBtn: 'สร้างโปรไฟล์ใหม่',
      searchPlaceholder: 'ค้นหาชื่อหรือหมายเหตุ...',
      searchAria: 'ค้นหาชื่อหรือหมายเหตุ',
      colName: 'ชื่อโปรไฟล์ / ประเภท',
      colLastDate: 'อัปเดตล่าสุด',
      colStatus: 'สถานะการวัด',
      colAction: 'การจัดการ',
      statusMeasured: 'บันทึกสัดส่วนแล้ว',
      statusUnmeasured: 'ยังไม่วัดตัว',
      measureAction: 'เริ่มวัดตัว',
      editAction: 'แก้ไข',
      deleteAction: 'ลบ',
      catWomen: 'หญิง',
      catMen: 'ชาย',
      catDressForm: 'หุ่นมาตรฐาน',
      catOther: 'อื่นๆ',
      loadingLabel: 'กำลังโหลดข้อมูลโปรไฟล์...',
      unauthTitle: 'เข้าสู่ระบบเพื่อจัดการโปรไฟล์สัดส่วน',
      unauthDesc: 'ข้อมูลโปรไฟล์จะถูกเก็บแยกเฉพาะบัญชีของคุณใน Cloud Firestore อย่างปลอดภัย',
      unauthSignInBtn: 'เข้าสู่ระบบด้วย Google',
      emptySearchTitle: (q) => `ไม่พบโปรไฟล์ที่ตรงกับ "${q}"`,
      emptyTitle: 'ยังไม่มีโปรไฟล์สัดส่วน',
      emptySearchDesc: 'ลองเปลี่ยนคำค้นหาหรือล้างคำค้นหาเพื่อดูรายการทั้งหมด',
      emptyDesc: 'เริ่มต้นด้วยการสร้างโปรไฟล์สำหรับตัวคุณเอง ลูกค้า นางแบบ หรือหุ่นมาตรฐาน',
      clearSearch: 'ล้างคำค้นหา',
      createFirstBtn: 'สร้างโปรไฟล์แรก',
      createModalTitle: 'สร้างโปรไฟล์ใหม่',
      editModalTitle: 'แก้ไขโปรไฟล์',
      closeAria: 'ปิดหน้าต่าง',
      fieldName: 'ชื่อ / ชื่อเล่น',
      fieldNamePlaceholder: 'เช่น น้องมายด์ (หุ่นโชว์), คุณสมชาย',
      fieldNameRequired: 'กรุณาระบุชื่อโปรไฟล์',
      fieldCategory: 'ประเภท / หมวดหมู่อ้างอิง',
      fieldNote: 'หมายเหตุ (ไม่บังคับ)',
      fieldNotePlaceholder: 'เช่น โปรเจกต์ชุดราตรี ปี 3',
      cancelBtn: 'ยกเลิก',
      saveBtn: 'บันทึกโปรไฟล์',
      savingBtn: 'กำลังบันทึก...',
      deleteTitle: 'ยืนยันการลบโปรไฟล์',
      deleteDesc: (name) => `ต้องการลบโปรไฟล์ "${name}" หรือไม่ การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
      deleteConfirmBtn: 'ยืนยันลบ',
      deletingBtn: 'กำลังลบ...',
      errorLoad: 'ไม่สามารถโหลดข้อมูลโปรไฟล์ได้ กรุณาลองใหม่อีกครั้ง',
      errorSave: 'ไม่สามารถบันทึกโปรไฟล์ได้ กรุณาลองใหม่อีกครั้ง',
      errorDelete: 'ไม่สามารถลบโปรไฟล์ได้ กรุณาลองใหม่อีกครั้ง',
      dismissLabel: 'ปิด',
    },
    measure: {
      meta: 'Measurement Engine · Module 4',
      title: 'วัดตัว',
      subtitle: 'บันทึกสัดส่วนทีละขั้นตอนพร้อมแผนผังสรีระ แปลงหน่วย cm / inch แบบเรียลไทม์ และตรวจสอบค่าอัตโนมัติ',
      categoryAria: 'เลือกหมวดหมู่เสื้อผ้า',
      unitLabel: 'หน่วยแสดงผล',
      unitAria: 'เลือกหน่วยวัด',
      progressAria: 'ความคืบหน้าขั้นตอน',
      stepPrefix: 'ขั้นตอนที่',
      optional: 'ไม่บังคับ',
      instructionHeading: 'คำแนะนำตำแหน่งวัด',
      inputLabel: (unit) => `ค่าที่วัดได้ (${unit})`,
      unitScaffoldNote:
        'ระบบแปลงและจัดเก็บเป็นหน่วยเซนติเมตร (cm) มาตรฐานอัตโนมัติ',
      prevBtn: 'ย้อนกลับ',
      nextBtn: 'ถัดไป',
      guideTitle: 'แผนผังสรีระ',
      guidePlaceholder: 'Interactive Guide',
      guideCurrentLabel: 'ตำแหน่งที่วัด',
      guideAriaPrefix: 'แผนผังตำแหน่งวัดตัว',
    },
    pattern: {
      meta: 'Ease & 2D Drafting · Module 5',
      title: 'Pattern Preview',
      subtitle:
        'คำนวณค่าเผื่อหลวมตามรูปทรงและดูตัวอย่างโครงร่างแพทเทิร์น 2 มิติแบบเรียลไทม์จากสัดส่วนที่บันทึกไว้',
      exportBtn: 'ส่งออก PDF',
      exportNotice: 'ฟังก์ชันส่งออกเอกสาร PDF ขนาด A4 และ QR Sharing จะพัฒนาใน Module 6',
      acknowledgeBtn: 'รับทราบ',
      categoryAria: 'เลือกหมวดหมู่แพทเทิร์น',
      sideAria: 'เลือกมุมมองแพทเทิร์น',
      sideFront: 'ชิ้นหน้า',
      sideBack: 'ชิ้นหลัง',
      sideFrontEn: 'Front Panel',
      sideBackEn: 'Back Panel',
      unitPrefix: 'Unit',
      canvasTitle: (catLabel, sideLabel) => `แบบร่าง${catLabel} · ${sideLabel}`,
      canvasDesc:
        'โครงร่าง Canvas สำหรับแสดงเส้นแพทเทิร์น 2 มิติเบื้องต้นใน Module 5 โดยจะไม่สร้างเรขาคณิตจำลองในโมดูลนี้',
      canvasScaleNote: 'แสดงสเกลจำลองสำหรับจัดเลย์เอาต์',
      canvasExportNote: 'A4 Print-Ready · Module 6',
      annotationsTitle: 'ตำแหน่งกำกับสัดส่วน (Annotations)',
      annotationsSubtitle: 'แสดงรายการช่องข้อมูลที่จะผูกกับค่าสัดส่วนและค่าเผื่อหลวมใน Module 5',
      disclaimer:
        'หมายเหตุ: ภาพร่างแพทเทิร์นในระบบนี้มีวัตถุประสงค์เพื่อเป็นแนวทางเบื้องต้นทางการศึกษา ไม่ใช่แพทเทิร์นสำเร็จรูปสำหรับงานตัดเย็บระดับอุตสาหกรรม',
    },
    settings: {
      meta: 'Account & Preferences',
      title: 'ตั้งค่า',
      subtitle: 'กำหนดค่าเริ่มต้นของการแสดงผลบนหน้าจอ เข้าสู่ระบบด้วย Google เพื่อซิงก์การตั้งค่ากับบัญชีของคุณ',
      unitTitle: 'หน่วยวัดเริ่มต้น',
      unitDesc: 'เลือกระหว่างเซนติเมตร (cm) และนิ้ว (inch) สำหรับแสดงผลในหน้าวัดตัวและ Pattern Preview',
      unitAria: 'หน่วยวัดเริ่มต้น',
      unitCm: 'cm (ซม.)',
      unitInch: 'inch (นิ้ว)',
      langTitle: 'ภาษาของอินเทอร์เฟซ',
      langDesc: 'เลือกภาษาสำหรับแสดงผลข้อความและเมนูทั้งหมดในแอปพลิเคชัน',
      langAria: 'ภาษาของอินเทอร์เฟซ',
      langTh: 'ไทย',
      langEn: 'Eng',
      dateTitle: 'รูปแบบการแสดงวันที่',
      dateDesc: 'รองรับทั้งพุทธศักราช (พ.ศ.) และคริสต์ศักราช (ค.ศ.)',
      datePreviewLabel: 'ตัวอย่างวันนี้',
      dateAria: 'รูปแบบการแสดงวันที่',
      dateBE: 'พ.ศ. (B.E.)',
      dateAD: 'ค.ศ. (A.D.)',
      accountTitle: 'บัญชีผู้ใช้งาน',
      accountDesc: 'เชื่อมต่อ Firebase Authentication (Google Sign-In) และบันทึกค่าตั้งต้นของคุณลงใน Cloud Firestore',
      signInBtn: 'เข้าสู่ระบบด้วย Google',
      signOutBtn: 'ออกจากระบบ',
      signedInAs: 'เข้าสู่ระบบแล้วในชื่อ',
      syncSavedNote: 'เชื่อมต่อ Cloud Firestore แล้ว · การตั้งค่าหน่วยวัด ภาษา และรูปแบบวันที่จะซิงก์กับบัญชีของคุณ',
      syncingNote: 'กำลังบันทึกการตั้งค่า...',
      notSignedInTitle: 'ยังไม่ได้เข้าสู่ระบบ',
      notSignedInDesc: 'เข้าสู่ระบบด้วย Google เพื่อบันทึกค่าตั้งต้นลงใน Cloud Firestore (Region: asia-southeast1)',
      authLoading: 'กำลังตรวจสอบสถานะบัญชี...',
      unverifiedEmailNote: 'กรุณายืนยันอีเมลก่อนบันทึกข้อมูลลงฐานข้อมูล',
      prefsErrorTitle: 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
      authErrorTitle: 'ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง',
      dismissLabel: 'ปิด',
    },
    garments: {
      top: {
        label: 'เสื้อ',
        secondaryLabel: 'Top',
        shortDesc: 'รอบอก เอว ไหล่ ความยาวตัวเสื้อ และวงแขน',
      },
      trousers: {
        label: 'กางเกง',
        secondaryLabel: 'Trousers',
        shortDesc: 'รอบเอว สะโพก ความยาวเป้า และรอบขากางเกง',
      },
      skirt: {
        label: 'กระโปรง',
        secondaryLabel: 'Skirt',
        shortDesc: 'รอบเอว สะโพกบน สะโพกล่าง และความยาวกระโปรง',
      },
    },
  },
  en: {
    nav: {
      ariaDesktop: 'Main navigation',
      ariaMobile: 'Mobile navigation',
      dashboard: 'Dashboard',
      profiles: 'Measurement Profiles',
      measure: 'Measure',
      patternPreview: 'Pattern Preview',
      collaboration: 'Submit & Review',
      settings: 'Settings',
      shortDashboard: 'Home',
      shortProfiles: 'Profiles',
      shortMeasure: 'Measure',
      shortPattern: 'Pattern',
      shortCollaboration: 'Review',
      shortSettings: 'Settings',
      startMeasure: 'Start',
      sidebarFooterTitle: 'Body Measurement & Pattern',
      sidebarFooterSub: 'BODY LAB · Module 2',
      signInShort: 'Sign in',
      signInGoogle: 'Sign in with Google',
      signOut: 'Sign out',
    },
    dashboard: {
      tagline: 'Body Measurement & Pattern Assistant',
      welcomeDesc:
        'Welcome to your studio assistant for recording body measurements and preparing preliminary patterns. Designed for fashion students and everyday makers who value clarity and precision.',
      startMeasure: 'Start Measuring',
      createProfile: 'New Profile',
      ribbonMode: 'Foundation Mode',
      ribbonUnit: 'Current Unit',
      ribbonDate: 'Date Format',
      dateBE: 'B.E. (พ.ศ.)',
      dateAD: 'A.D. (ค.ศ.)',
      ribbonCategories: 'Top / Trousers / Skirt',
      summaryTitle: 'Recording Summary',
      summaryNote: 'Synced from your measurement profiles',
      statProfilesLabel: 'Total Profiles',
      statProfilesHint: 'No records saved yet',
      statSessionsLabel: 'Measured Profiles',
      statSessionsHint: 'Ready for Pattern Preview',
      statCategoriesLabel: 'Garment Categories',
      categoriesTitle: 'Select Garment Category',
      viewPatternPreview: 'View Pattern Preview',
      stepScaffoldSuffix: 'points',
      recentTitle: 'Recent Measurement Profiles',
      viewAll: 'View all',
      emptyTitle: 'No measurement profiles yet',
      emptyDesc:
        'Module 1 intentionally displays an empty state with no mock records. Real profile creation and storage will be connected in Module 3.',
      openProfilesBtn: 'Open Measurement Profiles',
    },
    profiles: {
      meta: 'Personal Database · Module 3',
      title: 'Measurement Profiles',
      subtitle: 'Create, edit, search, and delete profiles for models, clients, or dress forms.',
      addBtn: 'New Profile',
      searchPlaceholder: 'Search name or notes...',
      searchAria: 'Search name or notes',
      colName: 'Profile / Category',
      colLastDate: 'Last Updated',
      colStatus: 'Status',
      colAction: 'Actions',
      statusMeasured: 'Measured',
      statusUnmeasured: 'No Measurements',
      measureAction: 'Measure',
      editAction: 'Edit',
      deleteAction: 'Delete',
      catWomen: 'Women',
      catMen: 'Men',
      catDressForm: 'Dress Form',
      catOther: 'Other',
      loadingLabel: 'Loading profiles...',
      unauthTitle: 'Sign in to manage measurement profiles',
      unauthDesc: 'Profiles are stored privately under your own account in Cloud Firestore.',
      unauthSignInBtn: 'Sign in with Google',
      emptySearchTitle: (q) => `No profiles matching "${q}"`,
      emptyTitle: 'No measurement profiles yet',
      emptySearchDesc: 'Try a different keyword or clear the search to see all profiles.',
      emptyDesc: 'Start by creating a profile for yourself, a client, a model, or a dress form.',
      clearSearch: 'Clear Search',
      createFirstBtn: 'Create First Profile',
      createModalTitle: 'New Measurement Profile',
      editModalTitle: 'Edit Profile',
      closeAria: 'Close dialog',
      fieldName: 'Full Name / Nickname',
      fieldNamePlaceholder: 'e.g., Mind (Dress Form), Somchai',
      fieldNameRequired: 'Please enter a profile name.',
      fieldCategory: 'Reference Category',
      fieldNote: 'Note (optional)',
      fieldNotePlaceholder: 'e.g., Year 3 evening gown project',
      cancelBtn: 'Cancel',
      saveBtn: 'Save Profile',
      savingBtn: 'Saving...',
      deleteTitle: 'Confirm Profile Deletion',
      deleteDesc: (name) => `Delete profile "${name}"? This action cannot be undone.`,
      deleteConfirmBtn: 'Delete',
      deletingBtn: 'Deleting...',
      errorLoad: 'Could not load profiles. Please try again.',
      errorSave: 'Could not save profile. Please try again.',
      errorDelete: 'Could not delete profile. Please try again.',
      dismissLabel: 'Dismiss',
    },
    measure: {
      meta: 'Measurement Engine · Module 4',
      title: 'Measure',
      subtitle: 'Step-by-step measurement workflow with interactive body guide, live cm/inch conversion, and validation.',
      categoryAria: 'Select garment category',
      unitLabel: 'Display unit',
      unitAria: 'Select measurement unit',
      progressAria: 'Step progress',
      stepPrefix: 'Step',
      optional: 'Optional',
      instructionHeading: 'Measurement Landmark Guide',
      inputLabel: (unit) => `Measured value (${unit})`,
      unitScaffoldNote:
        'Values are normalized and stored canonically in cm.',
      prevBtn: 'Previous',
      nextBtn: 'Next',
      guideTitle: 'Body Guide',
      guidePlaceholder: 'Interactive Guide',
      guideCurrentLabel: 'Active landmark',
      guideAriaPrefix: 'Measurement body guide',
    },
    pattern: {
      meta: 'Ease & 2D Drafting · Module 5',
      title: 'Pattern Preview',
      subtitle: 'Calculate garment ease allowances and inspect interactive 2D flat pattern blocks in real time.',
      exportBtn: 'Export PDF',
      exportNotice: 'A4 PDF export and QR sharing will be implemented in Module 6.',
      acknowledgeBtn: 'Got it',
      categoryAria: 'Select pattern category',
      sideAria: 'Select pattern view mode',
      sideFront: 'Front',
      sideBack: 'Back',
      sideFrontEn: 'Front',
      sideBackEn: 'Back',
      unitPrefix: 'Unit',
      canvasTitle: (catLabel, sideLabel) => `${catLabel} · ${sideLabel}`,
      canvasDesc:
        'Canvas scaffold reserved for preliminary 2D pattern lines in Module 5. No mock geometry is generated in this module.',
      canvasScaleNote: 'Reference grid for layout preview',
      canvasExportNote: 'A4 Print-Ready · Module 6',
      annotationsTitle: 'Measurement Annotations',
      annotationsSubtitle: 'Placeholder slots that will bind to body measurements and ease values in Module 5.',
      disclaimer:
        'Note: Preliminary pattern previews are intended as educational drafting aids and are not production-ready industrial patterns.',
    },
    settings: {
      meta: 'Account & Preferences',
      title: 'Settings',
      subtitle: 'Configure display preferences. Sign in with Google to save and sync them to your account.',
      unitTitle: 'Default Measurement Unit',
      unitDesc: 'Choose centimeters (cm) or inches (inch) for display on Measure and Pattern Preview pages.',
      unitAria: 'Default measurement unit',
      unitCm: 'cm',
      unitInch: 'inch',
      langTitle: 'Interface Language',
      langDesc: 'Choose the display language for all menus and labels across the app.',
      langAria: 'Interface language',
      langTh: 'ไทย',
      langEn: 'Eng',
      dateTitle: 'Date Display Format',
      dateDesc: 'Supports both Buddhist Era (B.E.) and Common Era (A.D.) formats.',
      datePreviewLabel: 'Today preview',
      dateAria: 'Date display format',
      dateBE: 'B.E. (พ.ศ.)',
      dateAD: 'A.D. (ค.ศ.)',
      accountTitle: 'User Account',
      accountDesc: 'Connected to Firebase Authentication (Google Sign-In) and Cloud Firestore for syncing your display preferences.',
      signInBtn: 'Sign in with Google',
      signOutBtn: 'Sign out',
      signedInAs: 'Signed in as',
      syncSavedNote: 'Connected to Cloud Firestore · Unit, language, and date format preferences sync to your account.',
      syncingNote: 'Saving preferences...',
      notSignedInTitle: 'Not signed in',
      notSignedInDesc: 'Sign in with Google to save your preferences to Cloud Firestore (Region: asia-southeast1).',
      authLoading: 'Checking account status...',
      unverifiedEmailNote: 'Please verify your email address before saving data.',
      prefsErrorTitle: 'Could not save your preferences. Please try again.',
      authErrorTitle: 'Could not sign in. Please try again.',
      dismissLabel: 'Dismiss',
    },
    garments: {
      top: {
        label: 'Top',
        secondaryLabel: 'เสื้อ',
        shortDesc: 'Bust, waist, shoulder width, garment length, and armhole.',
      },
      trousers: {
        label: 'Trousers',
        secondaryLabel: 'กางเกง',
        shortDesc: 'Waist, hip, crotch depth, and leg circumferences.',
      },
      skirt: {
        label: 'Skirt',
        secondaryLabel: 'กระโปรง',
        shortDesc: 'Waist, upper hip, full hip, and skirt length.',
      },
    },
  },
};

const STEP_TEXT_EN: Record<string, { group: string; instruction: string }> = {
  'top-bust': {
    group: 'Circumferences',
    instruction: 'Placeholder instructions for measuring bust circumference parallel to the floor (Module 4).',
  },
  'top-waist': {
    group: 'Circumferences',
    instruction: 'Placeholder instructions for measuring natural waist circumference at its narrowest point (Module 4).',
  },
  'top-hip': {
    group: 'Circumferences',
    instruction: 'Placeholder instructions for measuring full hip circumference at the widest area (Module 4).',
  },
  'top-shoulder': {
    group: 'Shoulder & Back',
    instruction: 'Placeholder instructions for measuring straight across between both shoulder points (Module 4).',
  },
  'top-neck': {
    group: 'Neck & Chest',
    instruction: 'Placeholder instructions for measuring base of neck comfortably without pulling tight (Module 4).',
  },
  'top-length': {
    group: 'Lengths',
    instruction: 'Placeholder instructions for measuring from shoulder or waist to desired hem (Module 4).',
  },
  'tr-waist': {
    group: 'Main Circumferences',
    instruction: 'Placeholder instructions for measuring natural waist line for trouser waistband (Module 4).',
  },
  'tr-upper-hip': {
    group: 'Main Circumferences',
    instruction: 'Placeholder instructions defining the lower abdomen landmark below the waist (Module 4).',
  },
  'tr-full-hip': {
    group: 'Main Circumferences',
    instruction: 'Placeholder instructions for measuring full hip around the widest seat area (Module 4).',
  },
  'tr-crotch': {
    group: 'Lengths & Crotch',
    instruction: 'Placeholder specifying the chosen crotch depth measurement method (Module 4).',
  },
  'tr-length': {
    group: 'Lengths & Crotch',
    instruction: 'Placeholder instructions for measuring side seam from waist down to hem (Module 4).',
  },
  'tr-thigh': {
    group: 'Leg Circumferences',
    instruction: 'Placeholder instructions for thigh, knee, calf, and hem circumferences (Module 4).',
  },
  'sk-waist': {
    group: 'Main Circumferences',
    instruction: 'Placeholder instructions for measuring natural waist line for skirt waistband (Module 4).',
  },
  'sk-upper-hip': {
    group: 'Main Circumferences',
    instruction: 'Placeholder instructions for lower abdomen landmark used for dart shaping (Module 4).',
  },
  'sk-full-hip': {
    group: 'Main Circumferences',
    instruction: 'Placeholder instructions for measuring full hip at the widest point (Module 4).',
  },
  'sk-length': {
    group: 'Length',
    instruction: 'Placeholder instructions for measuring from waistline down to desired skirt hem (Module 4).',
  },
};

export function getStepText(step: MeasurementStepScaffold, lang: AppLanguage) {
  if (lang === 'en') {
    const en = STEP_TEXT_EN[step.id];
    return {
      label: step.labelEn,
      secondaryLabel: step.labelTh,
      group: en?.group ?? step.groupTh,
      instruction: en?.instruction ?? step.instructionTh,
    };
  }
  return {
    label: step.labelTh,
    secondaryLabel: step.labelEn,
    group: step.groupTh,
    instruction: step.instructionTh,
  };
}

export function getAnnotationText(slot: AnnotationSlot, lang: AppLanguage) {
  if (lang === 'en') {
    return {
      label: slot.labelEn,
      secondaryLabel: slot.labelTh,
    };
  }
  return {
    label: slot.labelTh,
    secondaryLabel: slot.labelEn,
  };
}
