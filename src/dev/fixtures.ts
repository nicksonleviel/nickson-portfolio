/**
 * DEVELOPMENT-ONLY sample content.
 *
 * Loaded exclusively by src/repositories/mock when CONTENT_SOURCE=mock and
 * NODE_ENV !== "production". Everything here is generic placeholder material
 * used to judge layout. None of it is a real fact about the site owner.
 */
import { DEFAULT_APPEARANCE } from "@/lib/theme/presets";
import { defaultCategories, emptySeoEntry, emptyText } from "@/lib/content/defaults";
import { emptyAppShowcase, startingFocuses } from "@/lib/validation/content";
import type {
  Block,
  ContentSnapshot,
  LocalizedRich,
  LocalizedText,
  MediaRef,
  RichDoc,
  RichNode,
  Section,
} from "@/lib/validation/content";

const lt = (en: string, id = ""): LocalizedText => ({ en, id });

const p = (text: string): RichNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const li = (text: string): RichNode => ({ type: "listItem", content: [p(text)] });
const doc = (...content: RichNode[]): RichDoc => ({ type: "doc", content });
const rich = (en: RichDoc | null, id: RichDoc | null = null): LocalizedRich => ({ en, id });

const text = (id: string, en: string, idText?: string): Block => ({
  id,
  type: "richText",
  content: rich(doc(p(en)), idText ? doc(p(idText)) : null),
});

const section = (
  id: string,
  kind: Section["kind"],
  title: LocalizedText,
  blocks: Block[],
  hidden = false,
): Section => ({ id, kind, title, blocks, hidden });

/** A plain drawing that stands in for a scanned certificate. */
function sampleCertificate(): MediaRef {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850"><rect width="1200" height="850" fill="#f6f2e8"/><rect x="40" y="40" width="1120" height="770" fill="none" stroke="#8a7a52" stroke-width="6"/><text x="600" y="330" text-anchor="middle" font-family="serif" font-size="72" fill="#2b2b2b">Sample Certificate</text><text x="600" y="460" text-anchor="middle" font-family="serif" font-size="40" fill="#555">For layout review only</text></svg>`;
  return { id: "cert-image", type: "image", url: `data:image/svg+xml,${encodeURIComponent(svg)}`, width: 1200, height: 850, alt: lt("Sample certificate drawing") };
}

/** A plain drawing with the size of an iPhone screenshot. */
function sampleScreenshot(n: number, color: string): MediaRef {
  const rows = [0, 1, 2, 3].map((i) => `<rect x="80" y="${1180 + i * 290}" width="1019" height="240" rx="56" fill="#fff" fill-opacity=".1"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1179 2556"><rect width="1179" height="2556" fill="#15181b"/><text x="80" y="360" font-family="sans-serif" font-size="110" font-weight="700" fill="#fff">Screen ${n}</text><rect x="80" y="450" width="1019" height="660" rx="72" fill="${color}"/>${rows}</svg>`;
  return { id: `shot-${n}`, type: "image", url: `data:image/svg+xml,${encodeURIComponent(svg)}`, width: 1179, height: 2556, alt: n === 2 ? emptyText() : lt(`Sample screen ${n}`) };
}

const SAMPLE = "Sample content for layout review.";

const sampleSections = (prefix: string): Section[] => [
  section(`${prefix}-overview`, "overview", lt("Project overview", "Gambaran proyek"), [
    text(
      `${prefix}-b1`,
      `${SAMPLE} This paragraph stands in for a short summary of what the application does, who it is for and what stage it reached.`,
      `Konten contoh untuk meninjau tata letak. Paragraf ini menggantikan ringkasan singkat tentang fungsi aplikasi, penggunanya, dan tahap pengerjaannya.`,
    ),
  ]),
  section(`${prefix}-problem`, "problem", lt("Problem and objective"), [
    text(`${prefix}-b2`, `${SAMPLE} Describe the problem the project set out to solve and the objective that guided the work.`),
  ]),
];

export function createFixtureSnapshot(): ContentSnapshot {
  return {
    profile: {
      fullName: "Sample Developer",
      title: lt("iOS Developer", "Pengembang iOS"),
      subtitle: lt(
        "Native iOS development with a background in software engineering and AI.",
        "Pengembangan iOS native dengan latar belakang rekayasa perangkat lunak dan AI.",
      ),
      intro: lt(
        "This is sample introduction text used while the interface is being reviewed. Replace it from the admin dashboard.",
        "Ini adalah teks perkenalan contoh yang digunakan selama peninjauan antarmuka. Ganti melalui dasbor admin.",
      ),
      bio: lt(
        "Sample biography, first paragraph. It stands in for a few sentences about development background and what the owner is currently focused on.\n\nSample biography, second paragraph. It shows how longer text wraps inside the editorial measure on the About page.",
        "",
      ),
      portrait: null,
      showPortrait: false,
      statusBadge: { enabled: true, text: lt("Live now", "Aktif sekarang"), color: "accent" },
      availability: { enabled: false, text: emptyText() },
      contactCta: { heading: emptyText(), body: emptyText() },
      social: [
        { id: "s1", kind: "github", label: "GitHub", url: "https://github.com/" },
        { id: "s2", kind: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/" },
      ],
      contact: { email: "hello@example.com", phone: "+62 800 0000 0000", location: lt(""), wechat: "sampledev" },
      languages: [
        { id: "lang-id", name: lt("Indonesian", "Bahasa Indonesia"), level: "native" },
        { id: "lang-en", name: lt("English", "Bahasa Inggris"), level: "full-professional" },
        { id: "lang-ja", name: lt("Japanese", "Bahasa Jepang"), level: "elementary" },
      ],
    },
    siteConfig: {
      siteName: "Sample Portfolio",
      appearance: { ...DEFAULT_APPEARANCE, heroVisual: "phone", allowVisitorToggle: true },
      categories: defaultCategories(),
      focuses: startingFocuses(),
      seo: {
        titleTemplate: "%s | Sample Portfolio",
        description: lt("Sample portfolio of an iOS developer.", "Contoh portofolio seorang pengembang iOS."),
        ogImage: null,
        pages: { home: emptySeoEntry(), projects: emptySeoEntry(), about: emptySeoEntry(), contact: emptySeoEntry(), resume: emptySeoEntry() },
      },
      privacy: {
        noticeEnabled: true,
        notice: lt(
          "This site counts page views in aggregate to understand which pages are read. It stores no cookies and no information that identifies a visitor.",
          "Situs ini menghitung jumlah tampilan halaman secara agregat untuk memahami halaman mana yang dibaca. Situs ini tidak menyimpan cookie atau informasi yang mengidentifikasi pengunjung.",
        ),
      },
      analyticsEnabled: true,
      resume: null,
      resumeId: null,
    },
    projects: [
      {
        id: "p1",
        focuses: ["ios"],
        app: {
          ...emptyAppShowcase(),
          // The second one has a caption, to show how one looks under its screenshot.
          screenshots: ["#31537a", "#3d6b58", "#7a5531", "#5b4a86", "#7a3f4c"].map((color, i) => ({
            ...sampleScreenshot(i + 1, color),
            caption: i === 1 ? lt("Plans adjust when the day changes.", "Rencana menyesuaikan saat hari berubah.") : lt(""),
          })),
          appStoreUrl: "https://apps.apple.com/app/sample/id123456789",
          testFlightUrl: "https://testflight.apple.com/join/Sample01",
        },
        highlights: [
          { id: "h1", value: "#1", label: lt("Sample chart position", "Contoh peringkat") },
          { id: "h2", value: "4.9", label: lt("Sample store rating", "Contoh nilai di toko") },
        ],
        outcomes: lt("Sample outcome one\nSample outcome two", "Contoh hasil satu\nContoh hasil dua"),
        slug: "sample-ios-app",
        visibility: "visible",
        featured: true,
        order: 0,
        type: "project",
        category: "ios",
        technologies: ["Swift", "SwiftUI", "SwiftData", "XCTest"],
        technologiesLabel: { en: "", id: "" },
        year: 2025,
        title: lt("Sample iOS App", "Contoh Aplikasi iOS"),
        summary: lt(
          "A native iOS application sample used to review project cards and case study layout.",
          "Contoh aplikasi iOS native untuk meninjau kartu proyek dan tata letak studi kasus.",
        ),
        thumbnail: null,
        role: emptyText(),
        links: [],
        seo: emptySeoEntry(),
        sections: [
          ...sampleSections("p1"),
          section("p1-role", "role", lt("My role and contributions"), [
            {
              id: "p1-list",
              type: "richText",
              content: rich(
                doc({
                  type: "bulletList",
                  content: [li("Sample contribution one"), li("Sample contribution two"), li("Sample contribution three")],
                }),
              ),
            },
          ]),
          section("p1-arch", "architecture", lt("Architecture and implementation"), [
            text("p1-b3", `${SAMPLE} Explain how the app is structured and which patterns were used.`),
            {
              id: "p1-code",
              type: "code",
              language: "swift",
              code: "struct SampleView: View {\n  @State private var count = 0\n  var body: some View {\n    Button(\"Count: \\(count)\") { count += 1 }\n  }\n}",
              caption: lt("Illustrative snippet"),
            },
          ]),
          section("p1-results", "results", lt("Results and learnings"), [
            {
              id: "p1-metrics",
              type: "metrics",
              items: [
                { id: "m1", value: "00", label: lt("Sample metric") },
                { id: "m2", value: "00", label: lt("Sample metric") },
                { id: "m3", value: "00", label: lt("Sample metric") },
              ],
            },
          ]),
          section("p1-links", "links", lt("Relevant links"), [
            { id: "p1-l", type: "links", items: [{ id: "l1", label: lt("Source repository"), url: "https://github.com/" }] },
          ]),
        ],
      },
      {
        id: "p2",
        focuses: ["ios", "software"],
        app: emptyAppShowcase(),
        highlights: [],
        outcomes: emptyText(),
        slug: "sample-on-device-ml",
        visibility: "visible",
        featured: true,
        order: 1,
        type: "project",
        category: "ai-ml",
        technologies: ["Swift", "Core ML", "Python"],
        technologiesLabel: { en: "", id: "" },
        year: 2025,
        title: lt("Sample On-Device ML Project"),
        summary: lt("A second sample project, showing a card with an English-only description and the fallback behavior."),
        thumbnail: null,
        role: emptyText(),
        links: [],
        seo: emptySeoEntry(),
        sections: sampleSections("p2"),
      },
      {
        id: "p3",
        focuses: ["software"],
        app: emptyAppShowcase(),
        highlights: [],
        outcomes: emptyText(),
        slug: "sample-web-service",
        visibility: "visible",
        featured: false,
        order: 2,
        type: "project",
        category: "software",
        technologies: ["TypeScript", "Node.js", "PostgreSQL"],
        technologiesLabel: { en: "", id: "" },
        year: 2024,
        title: lt("Sample Backend Service", "Contoh Layanan Backend"),
        summary: lt("A sample software engineering project used to exercise category filtering."),
        thumbnail: null,
        role: emptyText(),
        links: [],
        seo: emptySeoEntry(),
        sections: sampleSections("p3"),
      },
      {
        id: "p4",
        focuses: ["ios"],
        app: emptyAppShowcase(),
        highlights: [],
        outcomes: emptyText(),
        slug: "sample-draft-only",
        visibility: "visible",
        featured: false,
        order: 3,
        type: "side",
        category: "experiments",
        technologies: ["SwiftUI"],
        technologiesLabel: { en: "", id: "" },
        year: null,
        title: lt("Sample Unpublished Experiment"),
        summary: lt("Exists only in the draft. It appears in preview but not on the public site until published."),
        thumbnail: null,
        role: emptyText(),
        links: [],
        seo: emptySeoEntry(),
        sections: sampleSections("p4"),
      },
    ],
    experience: [
      {
        id: "e1",
        organization: "Sample Organization",
        role: lt("iOS Developer Intern", "Pengembang iOS Magang"),
        employmentType: "internship",
        location: lt("Remote"),
        startDate: "2025-01",
        endDate: null,
        current: true,
        description: lt("Sample description of responsibilities.\nSecond sample line.", "Contoh deskripsi tanggung jawab."),
        technologies: ["Swift", "SwiftUI"],
        showOnHome: true,
        order: 0,
      },
      {
        id: "e2",
        organization: "Sample Company",
        role: lt("Software Engineering Intern"),
        employmentType: "internship",
        location: lt(""),
        startDate: "2024-06",
        endDate: "2024-08",
        current: false,
        description: lt("Sample description of a previous role."),
        technologies: ["TypeScript"],
        showOnHome: true,
        order: 1,
      },
    ],
    education: [
      {
        id: "d1",
        institution: "Sample University",
        degree: lt("Bachelor's degree", "Sarjana"),
        field: lt("Computer Science", "Ilmu Komputer"),
        startDate: "2022-09",
        endDate: null,
        current: true,
        description: lt("Sample description of coursework and focus."),
        achievements: lt("Sample achievement one\nSample achievement two"),
        showOnHome: true,
        order: 0,
      },
    ],
    certifications: [
      {
        id: "c1",
        kind: "certification",
        title: lt("Sample Certification", "Contoh Sertifikasi"),
        issuer: "Sample Institute",
        date: "2025-06",
        url: "https://example.com/verify",
        image: sampleCertificate(),
        imageChecked: true,
        showOnHome: true,
        order: 0,
      },
      {
        id: "c2",
        kind: "award",
        title: lt("Sample Award"),
        issuer: "Sample Foundation",
        date: "2024-11",
        url: "",
        image: null,
        imageChecked: false,
        showOnHome: true,
        order: 1,
      },
    ],
    skills: [
      {
        id: "k1",
        name: lt("iOS Development", "Pengembangan iOS"),
        description: lt(""),
        showOnHome: true,
        order: 0,
        skills: ["Swift", "SwiftUI", "UIKit", "SwiftData", "Xcode"].map((n, i) => ({ id: `k1-${i}`, name: n, level: lt(""), focuses: ["ios"] })),
      },
      {
        id: "k2",
        name: lt("Programming Languages", "Bahasa Pemrograman"),
        description: lt(""),
        showOnHome: true,
        order: 1,
        skills: ["Swift", "Python", "TypeScript"].map((n, i) => ({ id: `k2-${i}`, name: n, level: lt(""), focuses: ["software"] })),
      },
      {
        id: "k3",
        name: lt("AI / Machine Learning"),
        description: lt(""),
        showOnHome: true,
        order: 2,
        skills: ["Core ML", "PyTorch"].map((n, i) => ({ id: `k3-${i}`, name: n, level: lt(""), focuses: [] })),
      },
      {
        id: "k4",
        name: lt("Development Tools"),
        description: lt(""),
        showOnHome: true,
        order: 3,
        skills: ["Git", "GitHub Actions"].map((n, i) => ({ id: `k4-${i}`, name: n, level: lt(""), focuses: ["software"] })),
      },
    ],
  };
}
