import type { Text } from "../lib/types.ts";

export type Barber = {
  id: string;
  name: string;
  role: Text;
  bio: Text;
  years: number;
  /** Service ids this barber takes. */
  skills: string[];
  /** Weekdays off, 0 = Sunday. */
  daysOff: number[];
  shift: { start: string; end: string };
  /** Accent colour for avatar and calendar blocks. */
  tone: string;
};

export const barbers: Barber[] = [
  {
    id: "bima",
    name: "Bima",
    role: { id: "Head barber · fade specialist", en: "Head barber · fade specialist" },
    bio: {
      id: "Sembilan tahun di balik kursi. Terkenal dengan skin fade yang rapi sampai minggu ketiga.",
      en: "Nine years behind the chair. Known for skin fades that still look sharp in week three.",
    },
    years: 9,
    skills: ["signature", "skin-fade", "scissor", "combo", "beard"],
    daysOff: [2],
    shift: { start: "10:00", end: "21:00" },
    tone: "#c4342b",
  },
  {
    id: "raka",
    name: "Raka",
    role: { id: "Senior barber · classic cuts", en: "Senior barber · classic cuts" },
    bio: {
      id: "Spesialis gunting: pompadour, side part, dan potongan kantor yang tidak membosankan.",
      en: "A scissor specialist: pompadours, side parts and office cuts that aren't boring.",
    },
    years: 6,
    skills: ["signature", "scissor", "combo", "beard", "hot-towel"],
    daysOff: [3],
    shift: { start: "12:00", end: "21:00" },
    tone: "#1d2b4a",
  },
  {
    id: "sekar",
    name: "Sekar",
    role: { id: "Stylist · colour & texture", en: "Stylist · colour & texture" },
    bio: {
      id: "Pegang semua urusan warna dan perm. Jujur soal model yang cocok dengan jenis rambutmu.",
      en: "Handles every colour and perm. Honest about what will actually suit your hair.",
    },
    years: 5,
    skills: ["signature", "scissor", "colour", "perm", "kids"],
    daysOff: [1],
    shift: { start: "10:00", end: "18:00" },
    tone: "#b8893b",
  },
  {
    id: "dimas",
    name: "Dimas",
    role: { id: "Barber · beard & shave", en: "Barber · beard & shave" },
    bio: {
      id: "Tangan paling tenang untuk pisau cukur. Juga favorit anak-anak karena sabarnya.",
      en: "The steadiest hand with a razor. Also the kids' favourite, thanks to his patience.",
    },
    years: 4,
    skills: ["signature", "skin-fade", "beard", "hot-towel", "combo", "kids"],
    daysOff: [4],
    shift: { start: "10:00", end: "19:00" },
    tone: "#2f6b4f",
  },
];

export function findBarber(id: string | null | undefined): Barber | undefined {
  return barbers.find((barber) => barber.id === id);
}
