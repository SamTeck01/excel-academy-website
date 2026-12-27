"use client";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon, ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowRight02Icon, Award01Icon, CrownIcon, Book02Icon, BookOpen01Icon, Bookmark01Icon,
  Calendar03Icon, Call02Icon, Cancel01Icon, Certificate01Icon, ChartBarLineIcon, ChartLineData02Icon, CheckmarkCircle02Icon, Clock01Icon,
  Coupon01Icon, CreditCardIcon, CustomerSupportIcon, DashboardSquare01Icon, Delete02Icon, Download01Icon, Facebook01Icon, File01Icon,
  FilterIcon, Fire02Icon, GridViewIcon, HelpCircleIcon, Home01Icon, Idea01Icon, InstagramIcon, LibraryIcon, Linkedin01Icon, Location01Icon,
  LockIcon, Logout01Icon, Mail01Icon, Medal01Icon, Menu01Icon, Menu02Icon, Mortarboard01Icon, NewTwitterIcon, Note01Icon, NoteEditIcon,
  Notification01Icon, PlayCircleIcon, QuoteDownIcon, Remove01Icon, School01Icon, Search01Icon, SecurityCheckIcon, Settings01Icon,
  ShoppingBag02Icon, SmartPhone01Icon, StarIcon, Target02Icon, Task01Icon, Tick02Icon, TimeQuarterPassIcon, UserGroupIcon, UserIcon,
  ShoppingCartAdd01Icon, ShoppingCartCheck01Icon, TiktokIcon, Video01Icon, Wallet01Icon, WhatsappIcon, YoutubeIcon,
} from "@hugeicons/core-free-icons";

/** The site's icon set (Hugeicons), referenced by name so server pages can use it too. */
const SET = {
  add: Add01Icon, minus: Remove01Icon, down: ArrowDown01Icon, left: ArrowLeft01Icon, right: ArrowRight01Icon, arrow: ArrowRight02Icon,
  award: Award01Icon, crown: CrownIcon, book: Book02Icon, bookOpen: BookOpen01Icon, bookmark: Bookmark01Icon, calendar: Calendar03Icon, phone: Call02Icon,
  close: Cancel01Icon, certificate: Certificate01Icon, bars: ChartBarLineIcon, chart: ChartLineData02Icon, done: CheckmarkCircle02Icon,
  clock: Clock01Icon, coupon: Coupon01Icon, card: CreditCardIcon, support: CustomerSupportIcon, dashboard: DashboardSquare01Icon,
  trash: Delete02Icon, download: Download01Icon, facebook: Facebook01Icon, file: File01Icon, filter: FilterIcon, fire: Fire02Icon,
  grid: GridViewIcon, help: HelpCircleIcon, home: Home01Icon, idea: Idea01Icon, instagram: InstagramIcon, library: LibraryIcon,
  linkedin: Linkedin01Icon, location: Location01Icon, lock: LockIcon, logout: Logout01Icon, mail: Mail01Icon, medal: Medal01Icon,
  menu: Menu01Icon, list: Menu02Icon, cap: Mortarboard01Icon, x: NewTwitterIcon, notes: Note01Icon, note: NoteEditIcon,
  bell: Notification01Icon, play: PlayCircleIcon, quote: QuoteDownIcon, school: School01Icon, search: Search01Icon,
  secure: SecurityCheckIcon, settings: Settings01Icon, bag: ShoppingBag02Icon, mobile: SmartPhone01Icon, star: StarIcon,
  target: Target02Icon, exam: Task01Icon, tick: Tick02Icon, timer: TimeQuarterPassIcon, users: UserGroupIcon, user: UserIcon,
  cartAdd: ShoppingCartAdd01Icon, cartDone: ShoppingCartCheck01Icon, tiktok: TiktokIcon,
  video: Video01Icon, wallet: Wallet01Icon, whatsapp: WhatsappIcon, youtube: YoutubeIcon,
} satisfies Record<string, IconSvgElement>;

export type IconName = keyof typeof SET;

export function Icon({ name, size = 18, className, stroke = 1.6 }: { name: IconName; size?: number; className?: string; stroke?: number }) {
  return <HugeiconsIcon icon={SET[name]} size={size} strokeWidth={stroke} className={className} aria-hidden="true" />;
}
