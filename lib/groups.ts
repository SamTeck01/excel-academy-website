export type Group = {
  id: string; title: string; description: string; category: string; memberCount: number; joined: boolean; unread: number; allowReplies: boolean; removed: boolean;
  lastMessage: { name: string; text: string; mine: boolean } | null; lastActivity: string | null;
  admin: { uid: string | null; name: string; title: string }; instructions: { title: string; body: string }[];
};
export const groupLine = (g: Group) => [g.category, `${g.memberCount} member${g.memberCount === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
export const TERMS: [string, string][] = [
  ["Who can take part", "Community groups are for registered Excel Academy students. Join a group to post, reply and share files. Staff moderate every group."],
  ["Be respectful", "Treat other members with courtesy. No insults, harassment, hate speech, threats or discrimination of any kind."],
  ["Stay on topic", "Keep discussions about your studies, exams and professional development. No advertising, spam, chain messages or unrelated promotions."],
  ["Academic honesty", "Help each other learn, but do not share live exam questions, leaked papers or answers to assessments, and do not ask others to do your work for you."],
  ["Course materials", "Excel Academy videos, notes and slides are for your own study. Do not repost or sell them anywhere."],
  ["Files and photos", "Share only photos and PDFs you have the right to share. No explicit, violent or misleading content. Files are limited to 700 KB."],
  ["Privacy", "Do not post anyone's phone number, address, account details or other personal information, including your own. Never share passwords or payment details."],
  ["Moderation", "Staff may delete messages and remove or ban members who break these rules. A banned member cannot rejoin the group. To report a message, press Report under it."],
  ["Changes", "We may update these terms. Continuing to use the community means you accept the current version."],
];
