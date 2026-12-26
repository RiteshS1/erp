import type { salesChannels, warehouses } from "@/db/schema";
import type { Industry } from "@/lib/industries";
import { buildingMaterials } from "./building-materials";
import { consumerGoods } from "./consumer-goods";
import { electronics } from "./electronics";
import { fashion } from "./fashion";
import { pharmacy } from "./pharmacy";
import type { IndustryPack } from "./types";

export const PACKS: Record<Industry, IndustryPack> = {
  consumer_goods: consumerGoods,
  pharmacy,
  electronics,
  fashion,
  building_materials: buildingMaterials,
};

type WarehouseSeed = Pick<typeof warehouses.$inferInsert, "code" | "name" | "type" | "city" | "stateCode">;

/** Warehouse network shared by every template. */
export const WAREHOUSES: WarehouseSeed[] = [
  { code: "BHW-DC", name: "Bhiwandi Central DC", type: "central_dc", city: "Bhiwandi", stateCode: "27" },
  { code: "DEL-RDC", name: "Delhi Regional DC", type: "regional_dc", city: "New Delhi", stateCode: "07" },
  { code: "BLR-RDC", name: "Bengaluru Regional DC", type: "regional_dc", city: "Bengaluru", stateCode: "29" },
  { code: "MUM-DS1", name: "Mumbai Andheri Dark Store", type: "dark_store", city: "Mumbai", stateCode: "27" },
  { code: "PUN-ST1", name: "Pune Koregaon Park Store", type: "retail_store", city: "Pune", stateCode: "27" },
];

type ChannelSeed = Pick<typeof salesChannels.$inferInsert, "code" | "name" | "type"> & { warehouse: string };

/** Sales channels shared by every template. */
export const CHANNELS: ChannelSeed[] = [
  { code: "GT", name: "Distributors and dealers", type: "b2b", warehouse: "BHW-DC" },
  { code: "MT", name: "Chains and key accounts", type: "b2b", warehouse: "BHW-DC" },
  { code: "D2C", name: "Own website", type: "d2c", warehouse: "MUM-DS1" },
  { code: "AMZ", name: "Amazon Marketplace", type: "marketplace", warehouse: "BHW-DC" },
  { code: "FLK", name: "Flipkart Marketplace", type: "marketplace", warehouse: "BLR-RDC" },
  { code: "POS", name: "Company stores", type: "pos", warehouse: "PUN-ST1" },
];
