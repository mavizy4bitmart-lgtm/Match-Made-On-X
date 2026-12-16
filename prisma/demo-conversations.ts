// The demo login's matches and conversations. All of it is invented.
import { DEMO_LOGIN, DEMO_PROFILES } from "./demo-profiles";

export interface DemoMatch {
  /** The other person. Their display name is here only to make this readable. */
  with: string;
  daysAgo: number;
  messages: { from: "login" | "other"; body: string }[];
  /** How many of the latest messages the demo login hasn't seen. */
  unread: number;
}

const idOf = (name: string): string => {
  const person = DEMO_PROFILES.find((p) => p.plain.displayName === name);
  if (!person) throw new Error(`No demo person is called ${name}`);
  return person.id;
};

const login = (body: string) => ({ from: "login" as const, body });
const other = (body: string) => ({ from: "other" as const, body });

const MATCHES: DemoMatch[] = [
  {
    with: "Demo Wanjiru",
    daysAgo: 2,
    messages: [
      other("Hi Elias! Your profile mentions bad puns. I need evidence."),
      login("I wood never lie about that. I'm a carpenter."),
      other("Terrible. Please continue 😄"),
      login("What does a good Sunday look like for you?"),
      other(
        "Church, then lunch at my aunt's with far too many cousins. Yours?",
      ),
      login("Something slow in the oven and everyone around one table."),
      other("That sounds like home. Do you want children one day?"),
      login("Yes, I do. And I'd like them to know their cousins too."),
    ],
    unread: 0,
  },
  {
    with: "Demo Noa",
    daysAgo: 1,
    messages: [
      login("Hello Noa! How is Haifa this week?"),
      other("Rainy, so I'm baking. Do you cook, or only build the table?"),
      other("Also: how do you feel about moving one day?"),
    ],
    unread: 2,
  },
  {
    with: "Demo ليلى",
    daysAgo: 4,
    messages: [
      login("مرحبا ليلى! كيف حالك؟"),
      other("أهلا إلياس، أنا بخير. هل تحب البحر؟"),
      login("نعم، كثيرا. أحب المشي قرب الماء في الصباح."),
    ],
    unread: 0,
  },
  { with: "Demo Sofía", daysAgo: 3, messages: [], unread: 0 },
];

export const DEMO_MATCHES = MATCHES.map((match) => ({
  ...match,
  loginId: DEMO_LOGIN.id,
  otherId: idOf(match.with),
}));
