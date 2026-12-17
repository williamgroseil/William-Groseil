export type SupportedLanguage = "en" | "fr" | "es" | "pt" | "ko";
export type MaleVoiceChoice = "Charon" | "Fenrir";

export interface CareerPillar {
  id: string;
  title: string;
  discipline: string;
  description: string;
  wonnyPrompt: string;
}

export interface CareerMilestone {
  id: string;
  period: string;
  role: string;
  context: string;
  impact: string;
  wonnyPrompt: string;
}

export interface CareerProfile {
  fullName: string;
  headline: string;
  location: string;
  email: string;
  summary: string;
  pillars: CareerPillar[];
  milestones: CareerMilestone[];
}

export interface LanguageSpec {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
  regionLabel: string;
  greeting: string;
  introTrigger: string;
  switchTrigger: string;
  quickQuestions: string[];
}

export const HERO_PORTRAIT_IMAGE =
  "/src/assets/images/hero_william_studio_1797522865734.jpg";
export const STRATEGY_IMAGE =
  "/src/assets/images/career_global_strategy_1797522864814.jpg";
export const STUDIO_VOICE_IMAGE =
  "/src/assets/images/career_multilingual_studio_1797522866898.jpg";

export const SUPPORTED_LANGUAGES: LanguageSpec[] = [
  {
    code: "en",
    nativeName: "English",
    englishName: "English",
    regionLabel: "North America · UK · Global",
    greeting:
      "Good day. I am Wonny, voice advocate for Groseil William. How may I introduce his work to you?",
    introTrigger:
      "Greet the visitor warmly in polished English as Wonny, Groseil William's voice ambassador, and briefly invite them to ask about William's career and strengths.",
    switchTrigger:
      "Acknowledge smoothly in English that you have switched to English, and ask how you can present Groseil William's background.",
    quickQuestions: [
      "What makes Groseil William stand out as a leader?",
      "How does William navigate international markets?",
      "How can our team collaborate with William?",
    ],
  },
  {
    code: "fr",
    nativeName: "Français",
    englishName: "French",
    regionLabel: "France · Europe · Francophonie",
    greeting:
      "Bonjour. Je suis Wonny, la voix dédiée au parcours de Groseil William. Que souhaitez-vous découvrir ?",
    introTrigger:
      "Saluez chaleureusement le visiteur en français soigné en tant que Wonny, ambassadeur vocal de Groseil William, et invitez-le brièvement à poser ses questions sur sa carrière.",
    switchTrigger:
      "Confirmez avec élégance en français que nous poursuivons en français, et proposez de présenter le parcours de Groseil William.",
    quickQuestions: [
      "Quels sont les atouts majeurs de Groseil William ?",
      "Comment intervient-il sur des projets internationaux ?",
      "Comment contacter William pour une collaboration ?",
    ],
  },
  {
    code: "es",
    nativeName: "Español",
    englishName: "Spanish",
    regionLabel: "España · Latinoamérica",
    greeting:
      "Buenos días. Soy Wonny, el asistente vocal que presenta la trayectoria de Groseil William. ¿En qué puedo ayudarle?",
    introTrigger:
      "Saluda cordialmente al visitante en español profesional como Wonny, embajador vocal de Groseil William, e invítalo brevemente a conocer su carrera.",
    switchTrigger:
      "Confirma con naturalidad en español que continuamos en español y pregunta qué aspecto de la trayectoria de Groseil William desea explorar.",
    quickQuestions: [
      "¿Qué distingue el perfil profesional de Groseil William?",
      "¿Cuál es su enfoque en proyectos multiculturales?",
      "¿Cómo podemos trabajar junto a William?",
    ],
  },
  {
    code: "pt",
    nativeName: "Português",
    englishName: "Portuguese",
    regionLabel: "Brasil · Portugal · Lusofonia",
    greeting:
      "Olá. Sou Wonny, a voz dedicada à carreira de Groseil William. Como posso apresentar o trabalho dele hoje?",
    introTrigger:
      "Cumprimente o visitante com cordialidade em português executivo como Wonny, embaixador vocal de Groseil William, e convide-o a perguntar sobre sua carreira.",
    switchTrigger:
      "Confirme de forma natural em português que agora seguimos em português e pergunte o que gostaria de saber sobre Groseil William.",
    quickQuestions: [
      "Quais são os principais diferenciais de Groseil William?",
      "Como ele atua entre diferentes culturas e mercados?",
      "Qual é a melhor forma de iniciar uma parceria?",
    ],
  },
  {
    code: "ko",
    nativeName: "한국어",
    englishName: "Korean",
    regionLabel: "대한민국 · 동아시아",
    greeting:
      "안녕하십니까. 그로세유 윌리엄의 커리어를 소개하는 음성 어시스턴트 워니입니다. 무엇이 궁금하신가요?",
    introTrigger:
      "품격 있고 정중한 한국어로 방문객에게 인사하며 그로세유 윌리엄의 음성 앰배서더 워니임을 소개하고 커리어에 대해 편하게 질문해 달라고 안내하세요.",
    switchTrigger:
      "지금부터 한국어로 대화를 이어가겠다고 정중히 말씀드리고 그로세유 윌리엄의 경력과 강점에 대해 무엇을 알려드릴지 여쭤보세요.",
    quickQuestions: [
      "그로세유 윌리엄의 핵심 경쟁력은 무엇인가요?",
      "글로벌 및 다국어 협업 강점을 설명해 주세요.",
      "윌리엄과 협업이나 채용 문의를 하려면 어떻게 하나요?",
    ],
  },
];

export const DEFAULT_CAREER_PROFILE: CareerProfile = {
  fullName: "Groseil William",
  headline: "International Strategy, Cross-Cultural Leadership & Product Execution",
  location: "Paris · London · Seoul",
  email: "william.groseil@gmail.com",
  summary:
    "Groseil William is an international strategist and builder connecting European, Ibero-American, and East Asian ecosystems. Combining analytical clarity with fluent cross-cultural communication across five languages, William partners with founders, executive teams, and creative organizations to shape high-trust partnerships, refine product direction, and deliver complex initiatives across borders.",
  pillars: [
    {
      id: "pillar-strategy",
      title: "Cross-Border Strategy",
      discipline: "Market Expansion · Executive Alignment",
      description:
        "Translating ambitious commercial and product objectives into structured roadmaps tailored to local cultural nuance across Europe, the Americas, and Korea.",
      wonnyPrompt:
        "Highlight Groseil William's strength in cross-border strategy and how he aligns international teams across Europe, the Americas, and Korea.",
    },
    {
      id: "pillar-partnerships",
      title: "Multilingual Stakeholder Leadership",
      discipline: "Negotiation · Client Advisory",
      description:
        "Building durable trust directly with partners, clients, and leadership teams in English, French, Spanish, Portuguese, and Korean without translation friction.",
      wonnyPrompt:
        "Explain how Groseil William's five-language fluency creates trust and accelerates executive partnerships.",
    },
    {
      id: "pillar-execution",
      title: "Product & Creative Direction",
      discipline: "Concept to Delivery · Craft",
      description:
        "Bridging strategic intent and disciplined execution—guiding multidisciplinary teams from early concept framing through polished launch.",
      wonnyPrompt:
        "Describe Groseil William's approach to product and creative execution from concept to delivery.",
    },
  ],
  milestones: [
    {
      id: "milestone-global",
      period: "Current Focus",
      role: "International Advisory & Strategic Ventures",
      context: "Europe · Americas · East Asia",
      impact:
        "Advising organizations on international positioning, high-stakes partner development, and culturally resonant product launches.",
      wonnyPrompt:
        "Share an overview of Groseil William's current focus in international advisory and strategic ventures.",
    },
    {
      id: "milestone-cross-cultural",
      period: "Core Mandate",
      role: "Cross-Market Program & Partnership Lead",
      context: "Multilingual Operations",
      impact:
        "Unifying distributed product, design, and commercial stakeholders around shared KPIs and clear communication rhythms.",
      wonnyPrompt:
        "Tell the visitor how Groseil William leads distributed, multilingual programs and partner operations.",
    },
    {
      id: "milestone-foundation",
      period: "Foundation",
      role: "Multidisciplinary Strategy & Craft",
      context: "Design · Technology · Commerce",
      impact:
        "Developing a rare blend of editorial sensibility, technical literacy, and commercial rigor that underpins every engagement.",
      wonnyPrompt:
        "Explain the multidisciplinary foundation behind Groseil William's career and why teams value working with him.",
    },
  ],
};

export const CAREER_STORAGE_KEY = "groseil_william_career_profile_v1";
