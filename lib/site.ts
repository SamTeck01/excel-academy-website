/** Site-wide lists shared by server and client components. */
/** Exam bodies shown in the Courses menu, most popular first. */
export const MENU_BODIES = [
  ["ICAN", "Chartered Accountants of Nigeria"],
  ["ACCA", "Chartered Certified Accountants"],
  ["CITN", "Chartered Institute of Taxation"],
  ["CIS", "Chartered Institute of Stockbrokers"],
  ["ICSAN", "Chartered Governance Institute"],
  ["CIBN", "Chartered Institute of Bankers"],
  ["ANAN", "National Accountants of Nigeria"],
  ["CIMA", "Management Accountants"],
  ["CFA", "Chartered Financial Analyst"],
  ["CFE", "Certified Fraud Examiner"],
  ["CPA", "Certified Public Accountant"],
  ["JUPEB", "Pre-degree foundation"],
  ["PD", "Professional development"],
] as const;

export const NAV_LINKS = [
  ["/about", "About"],
  ["/blog", "Blog"],
  ["/contact", "Contact"],
  ["/app", "Get the app"],
] as const;

/** The Android app, until it is on Google Play. New version: add its files to public/download and change this. */
export const ANDROID_APP = {
  file: "/download/excel-academy-7.apk",
  size: "25 MB",
  older: "/download/excel-academy-7-older-phones.apk",
};
export const TUTOR_URL = "https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20I%27d%20like%20to%20become%20a%20tutor.";


/** The public website's home, from either address. */
export const siteHome = "https://excelacademyonline.com";
