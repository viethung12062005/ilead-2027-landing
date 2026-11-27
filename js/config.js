/* Single place to rebrand / reconfigure the whole site.
   Everything shown on the page is driven from here. */
window.SITE = {
  event: {
    name: "ILEAD 2027",
    tagline: "ILEAD 2027",
    subtitle: "Lead with purpose. Shape what's next.",
    startsAt: "2027-01-27T08:00:00+07:00",   /* ISO date of day 1, e.g. "2027-01-27T08:00:00+07:00"; empty hides the event countdown */
    dates: "27 – 31 January 2027",
    venue: "Cat Ba, Hai Phong (venue to be confirmed)",
    contactEmail: "oc@example.org",
    contactFinance: "finance@example.org",
    instagram: "https://instagram.com/"
  },

  /* Backend API base URL (e.g. "http://localhost:8787" in dev, or your deployed backend URL).
     Leave "" for offline DEMO MODE (localStorage only). */
  apiUrl: "",

  registrationOpen: true,
  internationalFormUrl: "",
  usdVndRate: 25000,

  /* Domestic VietQR payment (Techcombank). Confirmed automatically via payOS / SePay webhook. */
  bank: { bankCode: "TCB", accountNo: "19133180497081", accountName: "ILEAD 2027 ORGANIZING COMMITTEE", template: "qr_only" },

  /* Free-gift promotion. Slots are enforced server-side; "slots" here is only the fallback display. */
  promo: {
    startsAt: "2026-12-05T19:00:00+07:00",
    endsAt: "2026-12-07T23:59:00+07:00",
    deals: [
      { id: "deal-spark", name: "The Premium Spark", price: 169000, slots: 5, gift: "Limited keychain" },
      { id: "deal-flame", name: "The Flame Deal",   price: 149000, slots: 5, gift: "Sticker pack" },
      { id: "deal-duo",   name: "The Duo",          price: 258000, slots: 5, gift: "Tote bag" }
    ]
  },

  /* Merchandise. type "sizes" => pick quantity per size, "simple" => plain quantity */
  sizes: ["S", "M", "L", "XL", "2XL"],
  products: [
    { id: "tshirt",   name: "Standard T-shirt", price: 150000, type: "sizes",  blurb: "Official conference tee." },
    { id: "premium",  name: "Premium T-shirt",  price: 210000, type: "sizes",  blurb: "Heavier cotton, embroidered logo." },
    { id: "keychain", name: "Keychain",         price: 35000,  type: "simple", blurb: "Acrylic keychain." },
    { id: "sticker",  name: "Sticker pack",     price: 25000,  type: "simple", blurb: "Six waterproof stickers." }
  ],

  /* Placeholder numbers: replace with real figures */
  stats: [["5", "Days"], ["200+", "Delegates"], ["30+", "Sessions"], ["15+", "Nationalities"]],

  /* Conference text. Facts about dates and venue stay "to be announced" until confirmed. */
  about: [
    "ILEAD 2027 is the national conference of AIESEC in Vietnam. It brings young leaders from across the country together for several days of learning, connection and planning.",
    "Delegates take part in keynote talks, skills sessions and commission spaces led by experienced speakers, then return to their local committees with a clear plan for the year ahead.",
    "Between sessions there is time to meet peers from other cities, share what is working in your team, and enjoy the cultural programme that makes each ILEAD memorable."
  ],
  why: [
    ["Connect", "Meet peers and alumni from every region of the network"],
    ["Learn", "Practical sessions on leadership, teamwork and personal growth"],
    ["Plan", "Take home an action plan for your local committee"]
  ],
  who: "Members of AIESEC in Vietnam and invited international delegates.",

  vietnam: {
    intro: [
      "Vietnam is a country of about 100 million people, stretching in a long S-shape along the coast of Southeast Asia. From the mountains of the north to the Mekong Delta in the south, every region has its own landscape, food and rhythm of life.",
      "The country is home to 54 recognised ethnic groups. Many of them are known for brocade weaving, where patterns such as diamonds, zigzags and eight-petal flowers are woven into cloth by hand. The ILEAD 2027 identity takes its look from these textiles."
    ],
    stats: [
      ["~100M", "People"],
      ["54", "Ethnic groups"],
      ["3,260 km", "Coastline"],
      ["GMT+7", "One time zone"]
    ],
    highlights: [
      ["Heritage", "UNESCO World Heritage sites include Ha Long Bay, Hoi An Ancient Town and the Imperial City of Hue. In Hoi An, craftspeople still make silk lanterns by hand, and the old town glows with them on full-moon nights.", "assets/vietnam/vn-hoi-an-lanterns.jpg", "A lantern maker at work among colourful silk lanterns in Hội An", 1920, 1280],
      ["Food", "Pho, banh mi and iced milk coffee are only the start of a street-food culture famous across the world. Every region has its own bowl: beef pho in the north, bun cha in Hanoi, cao lau in Hoi An and hu tieu in the Mekong Delta.", "assets/vietnam/vn-pho.jpg", "A steaming bowl of beef pho topped with fresh herbs and chilli", 1920, 1440],
      ["Craft", "Brocade weaving carries the stories and symbols of each community from generation to generation. The Thai, Hmong and Muong peoples each have their own motifs and colours, and many are woven on wooden looms at home.", "assets/vietnam/vn-weaving.jpg", "Hand-woven brocade textiles with geometric patterns", 1400, 1050],
      ["People", "Warm, welcoming and proud of their roots. Vietnam is home to 54 ethnic groups, each with its own language, dress and festivals, and a young generation that is shaping what comes next in business, community and volunteering.", "assets/vietnam/vn-hmong-women.jpg", "Smiling Hmong women in traditional dress in Sa Pa", 1920, 1272]
    ]
  },

  venue: {
    name: "Cat Ba Island, Hai Phong",
    text: [
      "ILEAD 2027 is planned for Cat Ba Island in Hai Phong, on the edge of Ha Long Bay and Lan Ha Bay. The island is known for limestone peaks, forest trails, quiet beaches and floating fishing villages.",
      "The exact venue has not been chosen yet. It will be confirmed by the organising committee, and the address, map and travel details will be added here and sent to every registered delegate by e-mail."
    ],
    info: [
      ["Location", "Cat Ba Island, Cat Hai District, Hai Phong"],
      ["Venue", "To be confirmed"],
      ["Getting there", "Fly to Cat Bi Airport in Hai Phong or take a train or bus to Hai Phong, then continue by road and ferry to the island. Transfer details coming soon."],
      ["Accommodation", "Details coming soon"],
      ["Contact", "See the contact line in the footer"]
    ]
  },

  /* Cards shown on the short home page */
  teasers: [
    ["The conference", "What ILEAD is, who it is for, and who will speak.", "#conference"],
    ["About Vietnam", "A short introduction to the country that hosts you.", "#vietnam"],
    ["The venue", "Where to go, how to arrive, and where to stay.", "#venue"],
    ["Agenda", "A day-by-day look at the programme.", "#agenda"]
  ],

  speakers: [
    { name: "Linh Nguyen",  role: "Founder, Youth Impact Lab", bio: "Builds programmes that help young people start their own social projects." },
    { name: "Minh Tran",    role: "Head of People, Tech Company", bio: "Twelve years of experience growing teams and developing first-time leaders." },
    { name: "Hana Pham",    role: "AIESEC in Vietnam alumna", bio: "Former national president, now advising young leaders across Southeast Asia." },
    { name: "David Carter", role: "Leadership coach", bio: "Coaches student leaders on communication, resilience and decision making." }
  ],

  /* Day themes and sessions are a draft programme: times and rooms are confirmed later. */
  agenda: [
    { day: "Day 1", date: "27/01", theme: "Arrive and connect", items: [
      ["Arrival and check-in", "Collect your delegate badge and conference pack, and settle in."],
      ["Opening night", "Welcome from the organising committee and the first chance to meet the other delegates."] ] },
    { day: "Day 2", date: "28/01", theme: "Lead with purpose", items: [
      ["Keynote", "An opening talk on leadership in a changing world."],
      ["Commission space 1", "Small-group working sessions on the priorities of the year."],
      ["Networking night", "Meet peers from other committees in a relaxed setting."] ] },
    { day: "Day 3", date: "29/01", theme: "Learn and share", items: [
      ["Track sessions", "Choose the track that fits your role and learn from practitioners."],
      ["Cultural night", "An evening of Vietnamese culture, food and performance."] ] },
    { day: "Day 4", date: "30/01", theme: "Plan together", items: [
      ["Commission space 2", "Turn ideas into action plans for your local committee."],
      ["Celebration night", "Recognise the achievements of the past year together."] ] },
    { day: "Day 5", date: "31/01", theme: "Close and go further", items: [
      ["Closing session", "Reflect on what you learned and commit to your next step."],
      ["Travel home", "Safe journeys. The conference pack includes departure information."] ] }
  ],

  packages: [
    { id: "full", name: "Full Delegate", price: 1500000 },
    { id: "half-first", name: "Half Delegate (first half)", price: 900000 },
    { id: "half-second", name: "Half Delegate (second half)", price: 900000 },
    { id: "night", name: "Celebration Night only", price: 400000 }
  ],

  fees: {
    timeline: [
      ["Round 1", "1 – 15 Dec 2026"],
      ["Round 2", "16 – 31 Dec 2026"],
      ["Round 3", "1 – 15 Jan 2027"]
    ],
    payment: [
      "Complete the registration form",
      "Choose Bank Transfer (VietQR) or Card & Link",
      "Complete payment to confirm your spot instantly",
      "Receive your confirmation by e-mail"
    ],
    late: "Payments after the deadline may lose the delegate slot.",
    cancellation: "Cancellations made before Round 3 closes receive a refund minus a 10% processing fee.",
    substitution: "A registered delegate can be replaced by another member of AIESEC in Vietnam up to 7 days before the conference. Contact the organising committee."
  }
};
