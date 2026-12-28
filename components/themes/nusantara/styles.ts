export const traditions = {
  "solo-putri": {
    label: "Jawa · Solo Putri", ink: "#40291d", tint: "#efe2cd", cloth: "#232127",
    detail: "Beludru hitam bersulam emas dipadukan dengan jarik batik. Paes dan tujuh cunduk mentul menghiasi pengantin perempuan.",
  },
  "sunda-siger": {
    label: "Sunda · Siger", ink: "#284737", tint: "#e1ebe1", cloth: "#fff9ec",
    detail: "Siger dan untaian melati membingkai wajah pengantin perempuan. Kebaya dan beskap putih dipadukan dengan kain batik bermotif lereng.",
  },
  "minang-pesisir": {
    label: "Minangkabau · Pesisir Padang", ink: "#601a23", tint: "#f3dfd6", cloth: "#ae1427",
    detail: "Suntiang bertingkat, baju kurung merah dan songket keemasan menjadi ciri busana anak daro. Marapulai mengenakan saluak dari kain tenun.",
  },
  "bugis-sabbe": {
    label: "Bugis · Lipa’ Sabbe", ink: "#0a433f", tint: "#dcebe7", cloth: "#15504c",
    detail: "Baju bodo berlengan lebar dipadukan dengan lipa’ sabbe bercorak kotak. Mempelai pria mengenakan jas tutu’ dan songkok recca.",
  },
};

export type Tradition = keyof typeof traditions;

export function isTradition(slug: string): slug is Tradition {
  return Object.hasOwn(traditions, slug);
}
