// Every word, link and project on the site lives here.
// Change text, add a project or swap a link without touching the 3D code.
import type { IconName } from './icons'

export const links = {
  /** The number behind the call button, with country code and no spaces, like '+911234567890'.
   *  While it is empty the button says so and dials nothing. */
  phone: '',
  email: 'siddhup0109@gmail.com',
  linkedin: 'https://www.linkedin.com/in/siddhesh-patle-517b631a3',
  github: 'https://github.com/siddh9001',
  githubSecond: 'https://github.com/shadcomp357',
  resume: './Siddhesh_Patle_Resume.pdf',
}

/** What search results, link previews and the browser tab say. See search.ts. */
export const page = {
  title: 'Siddhesh Patle, ServiceNow Developer',
  description:
    'Siddhesh Patle is a CSA and CAD certified ServiceNow developer at Prodapt, working on Telecom Network Inventory, Order Management, CMDB and ITSM.',
  givenName: 'Siddhesh',
  familyName: 'Patle',
  jobTitle: 'ServiceNow Developer',
  employer: 'Prodapt',
  college: 'SRM Institute of Science and Technology',
  /** When the page first went online, and when its words last changed. Change `updated` when you change the words. */
  created: '2026-12-27T18:30:00+05:30',
  updated: '2026-12-30T18:20:00+05:30',
  /** The code from Google Search Console's HTML tag: only the part inside content="...". Keep it here, or Google forgets that the site is yours. */
  googleTag: '212PxBu-2soI-l37CAIH_3UNc-OGbACU2T27xd70pVM',
}

export const intro = {
  hello: 'Hi, I’m',
  name: 'Siddhesh Patle',
  role: 'ServiceNow Developer, CSA and CAD certified',
  text: 'I build enterprise ServiceNow applications across Telecom Network Inventory, Order Management, CMDB and ITSM. I take features from requirements and design through to testing and delivery, and I use Claude Code to build and test faster.',
  photo: { src: './media/siddhesh-patle.webp', alt: 'Portrait of Siddhesh Patle' },
  start: 'Start walking',
}
/** On the button that leads from one stop to the next. */
export const onward = 'Walk on'

export const skills: { heading: string; text: string; items: { icon: IconName; name: string }[]; alsoLabel: string; also: string[] } = {
  heading: 'What I build with',
  text: 'ServiceNow is my main platform. These are the tools I stack around it.',
  // From the top block down to the bottom row.
  items: [
    { icon: 'servicenow', name: 'ServiceNow' },
    { icon: 'javascript', name: 'JavaScript' },
    { icon: 'html', name: 'HTML' },
    { icon: 'css', name: 'CSS' },
    { icon: 'react', name: 'React' },
    { icon: 'next', name: 'Next.js' },
    { icon: 'python', name: 'Python' },
    { icon: 'git', name: 'Git' },
    { icon: 'claudecode', name: 'Claude Code' },
    { icon: 'mcp', name: 'MCP' },
  ],
  alsoLabel: 'On ServiceNow:',
  also: ['TNI', 'OMT', 'CMDB', 'ITSM', 'UI Builder', 'Flow Designer', 'Script Includes', 'Business Rules', 'REST APIs'],
}

export type Work = {
  id: string
  title: string
  where: string
  when?: string
  text: string
  /** Projects with their own arm on the signpost. */
  projects?: { name: string; text: string; href: string }[]
}

// Each entry has a place along the road: see src/world/landmarks.ts and the list in src/world/world.ts.
export const work: Work[] = [
  {
    id: 'work',
    title: 'Telecom Network Inventory',
    where: 'Prodapt, Senior Software Engineer',
    when: 'Jan 2024 to now',
    text: 'I built a feature that installs several pieces of equipment on a shelf through one change. It uses Script Includes on the server, UI Builder for the screens and Playwright for automated tests.',
  },
  {
    id: 'fiber-orders',
    title: 'Fiber internet orders',
    where: 'Prodapt',
    text: 'I built service orchestration in ServiceNow order management, supporting last-mile connectivity for 1M+ customers across the US. It connects systems through TM Forum APIs TMF641, TMF632 and TMF674.',
  },
  {
    id: 'knowledge-migration',
    title: 'Knowledge Migration App',
    where: 'ServiceNow project',
    text: 'I built an app that pulls text and images from outside sources and turns them into Knowledge Articles, replacing manual data entry. It has a UI Builder screen and a REST pipeline.',
  },
  {
    id: 'essay-grader',
    title: 'AI essay grader',
    where: 'CrackAdmission, Full Stack Engineering Intern',
    when: 'Aug 2023 to Jan 2024',
    text: 'I worked on a tool that grades MBA application essays and turns the feedback into structured reports. It has a React front end, a Python backend, OpenAI APIs and a payment gateway.',
  },
  {
    id: 'github',
    title: 'More on GitHub',
    where: 'Personal projects',
    text: 'Follow any arm of the signpost.',
    projects: [
      { name: 'ChatAssignment', text: 'Real-time chat', href: 'https://github.com/siddh9001/ChatAssignment' },
      { name: 'BigStack', text: 'A Stack Overflow clone', href: 'https://github.com/siddh9001/BigStack' },
      { name: 'Delivery-app', text: 'A food delivery clone', href: 'https://github.com/siddh9001/Delivery-app' },
      { name: 'SemanticSearch', text: 'Semantic search in Python', href: 'https://github.com/shadcomp357/SemanticSearch' },
    ],
  },
]

export const credentials = {
  id: 'credentials',
  heading: 'Certificates and awards',
  groups: [
    { icon: 'badge', title: 'ServiceNow certifications', lines: ['Certified System Administrator (CSA)', 'Certified Application Developer (CAD)'] },
    { icon: 'star', title: 'Awards at Prodapt', lines: ['Star of the Quarter', 'Star of the Month', 'Top performer as a fresher'] },
    { icon: 'cap', title: 'Education', lines: ['B.Tech in Computer Science and Engineering', 'SRM Institute of Science and Technology, 2019 to 2023'] },
  ] as { icon: 'badge' | 'star' | 'cap'; title: string; lines: string[] }[],
}

export const contact = {
  id: 'contact',
  heading: 'You made it to the top!',
  text: 'Thanks for walking with me. If you’re building something on ServiceNow, let’s talk.',
  call: 'Call me',
  /** Shown while links.phone is empty. */
  callSoon: 'My number is coming soon',
  again: 'Walk it again',
}

/** What each picture shows, for the page without 3D and for screen readers. */
export const views: Record<string, string> = {
  intro: 'An anime-style Siddhesh waves on a dirt road in a green valley with a lake and blossoming trees',
  skills: 'Robots and a crane stack blocks that carry the technology symbols in an open workshop',
  work: 'Three pieces of equipment sit side by side in one shelf of a small data center',
  'fiber-orders': 'Fiber lines run from a street cabinet to small houses with lit windows',
  'knowledge-migration': 'Pages pass under an arch in front of a library and come out as finished books',
  'essay-grader': 'A robot marks an essay on an easel beside a desk with a report on the screen',
  github: 'A signpost with one arm per project beside a tent and a campfire',
  credentials: 'CSA and CAD banners over a star, a gold cup and a graduation cap',
  contact: 'Siddhesh stands beside a red telephone box on a deck at the hilltop, above the clouds',
}
