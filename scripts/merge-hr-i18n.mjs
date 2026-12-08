#!/usr/bin/env node
// One-off merge script to add missing HR i18n keys into en.json and am.json
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, '..');

function deepMerge(target, source) {
  for (const k of Object.keys(source)) {
    const sv = source[k];
    if (sv && typeof sv === 'object' && !Array.isArray(sv)) {
      target[k] = target[k] && typeof target[k] === 'object' ? target[k] : {};
      deepMerge(target[k], sv);
    } else if (!(k in target)) {
      target[k] = sv;
    }
  }
  return target;
}

const enAdd = {
  hr: {
    nav: { team: "Team", system: "System" },
    dashboard: {
      greetingMorning: "Good morning",
      greetingAfternoon: "Good afternoon",
      greetingEvening: "Good evening",
      office: "in office",
      present: "present",
      people: "{{n}} people",
      payday: "Payday",
      period: "Period",
      total: "Total",
      employees: "Employees",
      openAttendance: "Open Attendance",
      markAttendance: "Mark Attendance",
      preparePayroll: "Prepare Payroll",
      allPayments: "View All",
      payments: "Payments",
      absencesMonth: "Absences This Month",
      pending: "Pending",
    },
    employees: {
      searchPlaceholder: "Search employees...",
      employee: "Employee",
      documents: "Documents",
      hint: "Click a row to open the employee profile.",
      newEmployee: "New Employee",
      officeSales: "Office & Sales",
      noResults: "No results",
    },
    form: {
      newTitle: "New Employee",
      editTitle: "Edit Employee",
      subtitle: "Fill in the employee's details",
      personal: "Personal Information",
      fullName: "First Name",
      firstName: "First Name",
      lastName: "Last Name",
      firstNamePlaceholder: "Enter first name",
      lastNamePlaceholder: "Enter last name",
      phone: "Phone",
      passport: "Passport / ID",
      tin: "TIN (Tax ID)",
      tinPlaceholder: "8 digits",
      tinError: "TIN must be exactly 8 digits",
      job: "Job Details",
      department: "Department",
      position: "Position",
      startDate: "Start Date",
      endDate: "End Date",
      pay: "Pay",
      payType: "Pay Type",
      dailyWage: "Daily wage",
      monthlySalary: "Monthly salary",
      rate: "Rate",
      perDay: "AMD / day",
      perMonth: "AMD / month",
      split: "Split",
      splitMode: "Split Mode",
      splitPercent: "Percentage",
      splitFixed: "Fixed bank amount",
      bankPercent: "Bank %",
      bankPart: "Bank %",
      cashPercent: "Cash %",
      cashPart: "Cash %",
      cashPercentAuto: "Cash % (auto)",
      fixedBankAmount: "Fixed bank amount (AMD)",
      bankAccount: "Bank Account",
      deductAbsences: "Deduct absences from salary",
      pensionApplies: "Pension applies",
      pensionHint: "For employees born 1974 or later",
      payInfoHint: "Cash + bank must equal 100% in percent mode.",
      saveEmployee: "Save Employee",
      docsHint: "Save the employee first to enable document uploads.",
      notUploaded: "Not uploaded",
      contractEndHint: "Leave empty if the contract has no end date.",
      rateError: "Rate is required and must be greater than 0",
      phoneError: "Invalid phone number",
      status: "Status",
      active: "Active",
      former: "Former",
      markAsFormer: "Mark as Former",
    },
    profile: {
      documents: "Documents",
      upload: "Upload",
      uploadDoc: "Upload document",
      noDocuments: "No documents uploaded",
      absences: "Absences",
      addAdjustment: "Add Adjustment",
      daysWorked: "Days worked",
      details: "Details",
      openAdvance: "Open Advance",
      paidThisYear: "Paid this year",
      paymentHistory: "Payment History",
    },
    docType: {
      contract: "Contract",
      passport: "Passport",
      tin: "TIN Certificate",
      other: "Other",
    },
    attendance: {
      weekend: "Weekend",
    },
  },
};

const amAdd = {
  hr: {
    nav: { team: "Թիմ", system: "Համակարգ" },
    dashboard: {
      greetingMorning: "Բարի լույս",
      greetingAfternoon: "Բարի կեսօր",
      greetingEvening: "Բարի երեկո",
      office: "գրասենյակ",
      present: "ներկա",
      people: "{{n}} մարդ",
      payday: "Վճ. ամսաթիվ",
      period: "Ժամանակաշրջան",
      total: "Ընդամենը",
      employees: "Աշխատակիցներ",
      openAttendance: "Բացել հաճախումները",
      markAttendance: "Նշել հաճախումը",
      preparePayroll: "Պատրաստել մ/վ",
      allPayments: "Բոլոր վճարումները",
      payments: "Վճարումներ",
      absencesMonth: "Բացակայություններ ամսում",
      pending: "Ընթացիկ",
    },
    employees: {
      searchPlaceholder: "Փնտրել աշխատակիցներ...",
      employee: "Աշխատակից",
      documents: "Փաստաթղթեր",
      hint: "Սեղմեք տողի վրա՝ աշխատակցի էջը բացելու համար։",
      newEmployee: "Նոր աշխատակից",
      officeSales: "Գրասենյակ և Վաճառք",
      noResults: "Արդյունքներ չկան",
    },
    form: {
      newTitle: "Նոր աշխատակից",
      editTitle: "Խմբագրել աշխատակցին",
      subtitle: "Լրացրեք աշխատակցի տվյալները",
      personal: "Անձնական տվյալներ",
      fullName: "Անուն",
      firstName: "Անուն",
      lastName: "Ազգանուն",
      firstNamePlaceholder: "Մուտքագրեք անունը",
      lastNamePlaceholder: "Մուտքագրեք ազգանունը",
      phone: "Հեռախոս",
      passport: "Անձնագիր / Նույնականացում",
      tin: "ՀՎՀՀ",
      tinPlaceholder: "8 թվանշան",
      tinError: "ՀՎՀՀ-ն պետք է լինի ուղիղ 8 թվանշան",
      job: "Աշխատանքային մանրամասներ",
      department: "Բաժին",
      position: "Պաշտոն",
      startDate: "Ընդունման ամսաթիվ",
      endDate: "Ավարտի ամսաթիվ",
      pay: "Վճարում",
      payType: "Վճարման տեսակ",
      dailyWage: "Օրավարձ",
      monthlySalary: "Ամսավարձ",
      rate: "Դրույք",
      perDay: "AMD / օր",
      perMonth: "AMD / ամիս",
      split: "Բաժանում",
      splitMode: "Բաժանման տեսակ",
      splitPercent: "Տոկոսային",
      splitFixed: "Ֆիքսված բանկ",
      bankPercent: "Բանկ %",
      bankPart: "Բանկ %",
      cashPercent: "Կանխիկ %",
      cashPart: "Կանխիկ %",
      cashPercentAuto: "Կանխիկ % (ավտ.)",
      fixedBankAmount: "Ֆիքսված բանկային գումար (AMD)",
      bankAccount: "Բանկային հաշիվ",
      deductAbsences: "Հանել բացակայությունները մ/վ-ից",
      pensionApplies: "Կուտ. կենսաթոշակը կիրառելի է",
      pensionHint: "1974 թ. կամ ավելի ուշ ծնված աշխատակիցների համար",
      payInfoHint: "Կանխիկ + բանկ պետք է հավասար լինի 100%-ի տոկոսային ռեժիմում։",
      saveEmployee: "Պահպանել աշխատակցին",
      docsHint: "Նախ պահպանեք աշխատակցին, ապա փաստաթուղթ վերբեռնեք։",
      notUploaded: "Վերբեռնված չէ",
      contractEndHint: "Թողեք դատարկ, եթե պայմանագիրը ավարտի ամսաթիվ չունի։",
      rateError: "Դրույքը պարտադիր է և պետք է լինի 0-ից մեծ",
      phoneError: "Սխալ հեռախոսահամար",
      status: "Կարգավիճակ",
      active: "Ակտիվ",
      former: "Նախկին",
      markAsFormer: "Նշել որպես նախկին",
    },
    profile: {
      documents: "Փաստաթղթեր",
      upload: "Վերբեռնել",
      uploadDoc: "Վերբեռնել փաստաթուղթ",
      noDocuments: "Փաստաթղթեր չկան",
      absences: "Բացակայություններ",
      addAdjustment: "Ավելացնել ճշգրտում",
      daysWorked: "Աշխ. օրեր",
      details: "Մանրամասներ",
      openAdvance: "Բաց կանխավճար",
      paidThisYear: "Այս տարի վճարված",
      paymentHistory: "Վճարումների պատմություն",
    },
    docType: {
      contract: "Պայմանագիր",
      passport: "Անձնագիր",
      tin: "ՀՎՀՀ վկայական",
      other: "Այլ",
    },
    attendance: {
      weekend: "Հանգստյան օր",
    },
  },
};

const enPath = join(root, 'src/assets/i18n/en.json');
const amPath = join(root, 'src/assets/i18n/am.json');

function readJson(p) {
  let s = readFileSync(p, 'utf8');
  if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
  return JSON.parse(s);
}
const en = readJson(enPath);
const am = readJson(amPath);

deepMerge(en, enAdd);
deepMerge(am, amAdd);

writeFileSync(enPath, JSON.stringify(en, null, 2) + '\n', 'utf8');
writeFileSync(amPath, JSON.stringify(am, null, 2) + '\n', 'utf8');

console.log('Merged HR i18n keys into en.json and am.json.');
