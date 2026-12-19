import type { Text } from "../lib/types.ts";

export type Category = "cut" | "beard" | "color" | "kids";

export type Service = {
  id: string;
  name: Text;
  blurb: Text;
  category: Category;
  /** Chair time including clean-up, a multiple of 15. */
  minutes: number;
  price: number;
  popular?: boolean;
};

export type AddOn = { id: string; name: Text; minutes: number; price: number };

export const categories: Record<Category, Text> = {
  cut: { id: "Potong", en: "Cuts" },
  beard: { id: "Jenggot & cukur", en: "Beard & shave" },
  color: { id: "Warna & tekstur", en: "Colour & texture" },
  kids: { id: "Anak", en: "Kids" },
};

export const services: Service[] = [
  {
    id: "signature",
    name: { id: "Signature Cut", en: "Signature Cut" },
    blurb: {
      id: "Konsultasi, potong, cuci, dan styling. Pilihan paling aman kalau masih bingung mau model apa.",
      en: "Consultation, cut, wash and styling. The safe pick if you're not sure what you want yet.",
    },
    category: "cut",
    minutes: 45,
    price: 85_000,
    popular: true,
  },
  {
    id: "skin-fade",
    name: { id: "Skin Fade", en: "Skin Fade" },
    blurb: {
      id: "Gradasi sampai kulit dengan transisi halus, dikerjakan pelan dan teliti. Termasuk cuci dan styling.",
      en: "A down-to-the-skin fade with a smooth blend, done slowly and precisely. Wash and styling included.",
    },
    category: "cut",
    minutes: 60,
    price: 100_000,
    popular: true,
  },
  {
    id: "scissor",
    name: { id: "Classic Scissor Cut", en: "Classic Scissor Cut" },
    blurb: {
      id: "Full gunting untuk rambut medium sampai panjang: side part, pompadour, atau textured crop.",
      en: "All-scissor cut for medium to long hair: side part, pompadour or a textured crop.",
    },
    category: "cut",
    minutes: 45,
    price: 85_000,
  },
  {
    id: "combo",
    name: { id: "Cut + Beard", en: "Cut + Beard" },
    blurb: {
      id: "Signature Cut ditambah rapikan jenggot dan handuk hangat. Hemat Rp 10.000 dibanding pesan terpisah.",
      en: "Signature Cut plus a beard trim and hot towel. Rp 10,000 less than booking both separately.",
    },
    category: "cut",
    minutes: 75,
    price: 135_000,
    popular: true,
  },
  {
    id: "beard",
    name: { id: "Beard Sculpt", en: "Beard Sculpt" },
    blurb: {
      id: "Bentuk ulang jenggot dan kumis, garis pipi dirapikan dengan pisau cukur, ditutup beard oil.",
      en: "Beard and moustache reshaped, cheek lines cleaned with a razor, finished with beard oil.",
    },
    category: "beard",
    minutes: 30,
    price: 60_000,
  },
  {
    id: "hot-towel",
    name: { id: "Hot Towel Shave", en: "Hot Towel Shave" },
    blurb: {
      id: "Cukur basah klasik dengan handuk hangat, pre-shave oil, dan pisau cukur. Wajah bersih, kulit tetap nyaman.",
      en: "A classic wet shave with hot towels, pre-shave oil and a straight razor. Smooth face, calm skin.",
    },
    category: "beard",
    minutes: 45,
    price: 75_000,
  },
  {
    id: "colour",
    name: { id: "Hair Colour", en: "Hair Colour" },
    blurb: {
      id: "Pewarnaan satu warna atau highlight tipis. Harga mulai dari, final setelah konsultasi panjang rambut.",
      en: "Single-colour or subtle highlights. Starting price, confirmed after we check your hair length.",
    },
    category: "color",
    minutes: 90,
    price: 250_000,
  },
  {
    id: "perm",
    name: { id: "Texture Perm", en: "Texture Perm" },
    blurb: {
      id: "Perm ringan untuk rambut lurus yang susah diatur. Hasil natural dan tahan sekitar tiga bulan.",
      en: "A light perm for flat, hard-to-style hair. Natural result that lasts about three months.",
    },
    category: "color",
    minutes: 120,
    price: 300_000,
  },
  {
    id: "kids",
    name: { id: "Kids Cut", en: "Kids Cut" },
    blurb: {
      id: "Untuk usia 12 tahun ke bawah. Barber yang sabar, kursi khusus anak, dan permen setelah selesai.",
      en: "For ages 12 and under. A patient barber, a kids' seat and a sweet when it's done.",
    },
    category: "kids",
    minutes: 30,
    price: 55_000,
  },
];

export const addOns: AddOn[] = [
  { id: "wash", name: { id: "Keramas + hair tonic", en: "Wash + hair tonic" }, minutes: 15, price: 20_000 },
  { id: "massage", name: { id: "Pijat kepala & bahu", en: "Head & shoulder massage" }, minutes: 15, price: 30_000 },
  { id: "mask", name: { id: "Masker komedo", en: "Blackhead mask" }, minutes: 15, price: 25_000 },
];

export function findService(id: string | null | undefined): Service | undefined {
  return services.find((service) => service.id === id);
}

export function findAddOn(id: string): AddOn | undefined {
  return addOns.find((addOn) => addOn.id === id);
}
