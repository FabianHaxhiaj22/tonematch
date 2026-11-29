/** Share card (M6c): content, sizes and layout, pure. Drawing is in src/features/share. */
export {
  CARD_FILE_NAMES,
  CARD_PALETTE,
  CARD_SIZE_IDS,
  CARD_SIZES,
  type CardColor,
  type CardSize,
} from "./config";
export {
  cardContent,
  cardSummary,
  type CardContent,
  type CardGem,
  type CardMetal,
  type Translate,
} from "./content";
export {
  layoutCard,
  type Box,
  type CardLayout,
  type DrawOp,
  type FontSpec,
  type Measure,
} from "./layout";
