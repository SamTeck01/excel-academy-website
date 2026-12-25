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
] as const;
export const TUTOR_URL = "https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20I%27d%20like%20to%20become%20a%20tutor.";


/** The public website's home, from either address. */
export const siteHome = "https://excelacademyonline.com";
