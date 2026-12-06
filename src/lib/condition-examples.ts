import polymer1 from "@/assets/guide/polymer-1.webp.asset.json";
import securityTape1 from "@/assets/guide/security-tape-1.webp.asset.json";
import stamp1 from "@/assets/guide/stamp-1.webp.asset.json";
import governorSignature1 from "@/assets/guide/governor-signature-1.webp.asset.json";
import writing1 from "@/assets/guide/writing-1.webp.asset.json";
import highlighter1 from "@/assets/guide/highlighter-1.webp.asset.json";
import lightInk1 from "@/assets/guide/light-ink-1.webp.asset.json";
import heavyInk1 from "@/assets/guide/heavy-ink-1.webp.asset.json";
import adhesive1 from "@/assets/guide/adhesive-1.webp.asset.json";
import dirt1 from "@/assets/guide/dirt-1.webp.asset.json";
import dirt2 from "@/assets/guide/dirt-2.webp.asset.json";
import burn1 from "@/assets/guide/burn-1.webp.asset.json";
import roundedCorner1 from "@/assets/guide/rounded-corner-1.webp.asset.json";
import roundedCorner2 from "@/assets/guide/rounded-corner-2.webp.asset.json";
import folds1 from "@/assets/guide/folds-1.webp.asset.json";
import centerFold1 from "@/assets/guide/center-fold-1.webp.asset.json";
import serrated1 from "@/assets/guide/serrated-1.webp.asset.json";
import serrated2 from "@/assets/guide/serrated-2.webp.asset.json";
import notFlat1 from "@/assets/guide/not-flat-1.webp.asset.json";
import ruptured1 from "@/assets/guide/ruptured-1.webp.asset.json";
import uncut1 from "@/assets/guide/uncut-1.webp.asset.json";
import pinhole1 from "@/assets/guide/pinhole-1.webp.asset.json";
import staplerHoles1 from "@/assets/guide/stapler-holes-1.webp.asset.json";
import puncture1 from "@/assets/guide/puncture-1.webp.asset.json";
import withdrawn1 from "@/assets/guide/withdrawn-1.webp.asset.json";
import rare1 from "@/assets/guide/rare-1.webp.asset.json";
import rare2 from "@/assets/guide/rare-2.webp.asset.json";
import replacement1 from "@/assets/guide/replacement-1.webp.asset.json";
import memorial1 from "@/assets/guide/memorial-1.webp.asset.json";
import memorial2 from "@/assets/guide/memorial-2.webp.asset.json";
import certificate1 from "@/assets/guide/certificate-1.webp.asset.json";

const url = (asset: { url: string }) => asset.url;

export const conditionExamples: Partial<Record<string, string[]>> = {
  polymer: [url(polymer1)],
  "security-tape": [url(securityTape1)],
  stamp: [url(stamp1)],
  "governor-signature": [url(governorSignature1)],
  writing: [url(writing1)],
  highlighter: [url(highlighter1)],
  "light-ink": [url(lightInk1)],
  "heavy-ink": [url(heavyInk1)],
  adhesive: [url(adhesive1)],
  dirt: [url(dirt1), url(dirt2)],
  burn: [url(burn1)],
  "rounded-corner": [url(roundedCorner1), url(roundedCorner2)],
  folds: [url(folds1)],
  "center-fold": [url(centerFold1)],
  serrated: [url(serrated1), url(serrated2)],
  "not-flat": [url(notFlat1)],
  ruptured: [url(ruptured1)],
  uncut: [url(uncut1)],
  pinhole: [url(pinhole1)],
  "stapler-holes": [url(staplerHoles1)],
  puncture: [url(puncture1)],
  withdrawn: [url(withdrawn1)],
  rare: [url(rare1), url(rare2)],
  replacement: [url(replacement1)],
  memorial: [url(memorial1), url(memorial2)],
  certificate: [url(certificate1)],
};
