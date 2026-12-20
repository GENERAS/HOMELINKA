import { neon } from "@neondatabase/serverless";
import { rwandaLocation } from "@devrw/rwanda-location";
import { config } from "dotenv";

config({ path: ".env.local" });

const sql = neon(process.env.DIRECT_URL ?? process.env.DATABASE_URL);

function resolveLocation(districtName, sectorName) {
  const district = rwandaLocation
    .getDistricts()
    .find((d) => d.name.toLowerCase() === districtName.toLowerCase());
  if (!district) throw new Error(`Unknown district: ${districtName}`);
  const sector = rwandaLocation
    .getSectors(district.code)
    .find((s) => s.name.toLowerCase() === sectorName.toLowerCase());
  if (!sector) throw new Error(`Unknown sector: ${districtName}/${sectorName}`);
  const cell = rwandaLocation.getCells(sector.code)[0];
  const village = rwandaLocation.getVillages(cell.code)[0];
  return {
    provinceCode: sector.provinceCode,
    provinceName: sector.provinceName,
    districtCode: sector.districtCode,
    districtName: sector.districtName,
    sectorCode: sector.code,
    sectorName: sector.name,
    cellCode: cell.code,
    cellName: cell.name,
    villageCode: village.code,
    villageName: village.name,
  };
}

const road = "https://res.cloudinary.com/demo/image/upload/w_1200,f_auto,q_auto";
const photo = (name) => `${road}/${name}`;

const samples = [
  {
    title: "Clean annex in Kimisagara",
    neighborhood: "Kimisagara",
    districtName: "Nyarugenge",
    propertyType: "annex",
    rentRwf: 75000,
    depositMonths: 1,
    waterType: "inside",
    electricityType: "separate cashpower",
    walkToRoadMins: 4,
    commonArea: "Kimisagara Youth Centre",
    houseRules: "Quiet hours after 10pm. Water included.",
    latitude: -1.956,
    longitude: 30.043,
    publicDescription:
      "Self-contained annex with private bathroom. Gated compound, safe neighborhood, 4 minutes to the bus stop.",
    hiddenDirections:
      "From Kimisagara Youth Centre, take the road towards Nyabugogo, third gate on the left with a blue metal door.",
    landlordName: "Mama Aline",
    landlordPhone: "0788000001",
    isFeatured: true,
    status: "available",
    media: ["cld-sample.jpg", "cld-sample-2.jpg", "cld-sample-3.jpg"],
  },
  {
    title: "Single room in Nyamirambo",
    neighborhood: "Nyamirambo",
    districtName: "Nyarugenge",
    propertyType: "single_room",
    rentRwf: 45000,
    depositMonths: 1,
    waterType: "shared tap",
    electricityType: "shared meter",
    walkToRoadMins: 2,
    commonArea: "Near Nyabugogo bus park",
    houseRules: "No loud music. Shared compound.",
    latitude: -1.972,
    longitude: 30.053,
    publicDescription:
      "Affordable single room in a quiet compound near the main tarmac. Shared water tap and toilet.",
    hiddenDirections:
      "Near the Green Hills Academy junction, behind the small shop, ask for the house of Papa Jean.",
    landlordName: "Papa Jean",
    landlordPhone: "0788000002",
    isFeatured: false,
    status: "available",
    media: ["cld-sample-4.jpg", "sample.jpg"],
  },
  {
    title: "2-bedroom house in Remera",
    neighborhood: "Remera",
    districtName: "Gasabo",
    propertyType: "house_2br",
    rentRwf: 180000,
    depositMonths: 2,
    waterType: "inside",
    electricityType: "separate cashpower",
    walkToRoadMins: 6,
    commonArea: "Remera-Kanombe road",
    houseRules: "Family preferred. No parties.",
    latitude: -1.948,
    longitude: 30.111,
    publicDescription:
      "Spacious 2-bedroom house with a sitting room and private compound. Perfect for a small family.",
    hiddenDirections:
      "Off the Remera-Kanombe road, take the street next to the pharmacy, house with a green gate.",
    landlordName: "Mr. Eric",
    landlordPhone: "0788000003",
    isFeatured: true,
    status: "available",
    media: ["cld-sample-5.jpg", "cld-sample.jpg"],
  },
  {
    title: "Single room in Kimironko",
    neighborhood: "Kimironko",
    districtName: "Gasabo",
    propertyType: "single_room",
    rentRwf: 60000,
    depositMonths: 1,
    waterType: "inside",
    electricityType: "separate cashpower",
    walkToRoadMins: 3,
    commonArea: "Kimironko Market",
    houseRules: "Single tenant. Visitors before 9pm.",
    latitude: -1.945,
    longitude: 30.126,
    publicDescription:
      "Bright single room close to Kimironko market. Independent cashpower meter and water inside.",
    hiddenDirections:
      "Near Kimironko market taxi park, red gate opposite the pharmacy.",
    landlordName: "Mama Chantal",
    landlordPhone: "0788000004",
    isFeatured: false,
    status: "rented",
    media: ["cld-sample-2.jpg"],
  },
];

async function main() {
  const existing = await sql`select count(*)::int as n from listings`;
  if (existing[0].n > 0) {
    console.log(
      `Skipping seed: listings table already has ${existing[0].n} row(s).`,
    );
    return;
  }

  for (const s of samples) {
    const rented = s.status === "rented";
    const location = resolveLocation(s.districtName, s.neighborhood);
    const [row] = await sql`
      insert into listings (
        title, neighborhood, province_code, province_name,
        district_code, district_name, sector_code, sector_name,
        cell_code, cell_name, village_code, village_name,
        property_type, rent_rwf, deposit_months,
        water_type, electricity_type, walk_to_road_mins,
        common_area, house_rules, latitude, longitude, public_description,
        hidden_directions, landlord_name, landlord_phone, is_featured, status,
        landlord_verified_at, last_verified_at, expires_at, rented_at,
        landmark, popular_area, advance_payment_months, utility_cost_rwf,
        other_charges_rwf, furnished, is_shared, has_water, has_electricity,
        private_bathroom, private_toilet, has_kitchen, has_parking,
        fenced_compound, tiled_floor, identity_verified_at, property_verified_at
      ) values (
        ${s.title}, ${location.sectorName}, ${location.provinceCode}, ${location.provinceName},
        ${location.districtCode}, ${location.districtName},
        ${location.sectorCode}, ${location.sectorName},
        ${location.cellCode}, ${location.cellName},
        ${location.villageCode}, ${location.villageName},
        ${s.propertyType}, ${s.rentRwf}, ${s.depositMonths},
        ${s.waterType}, ${s.electricityType}, ${s.walkToRoadMins},
        ${s.commonArea}, ${s.houseRules}, ${s.latitude}, ${s.longitude}, ${s.publicDescription},
        ${s.hiddenDirections}, ${s.landlordName}, ${s.landlordPhone}, ${s.isFeatured}, ${s.status}::listing_status,
        now() - interval '2 hours', now() - interval '2 hours', now() + interval '14 days', ${rented ? sql`now() - interval '16 hours'` : null},
        ${s.commonArea}, ${s.neighborhood}, 1, 0, 0, false,
        ${s.propertyType === "single_room"}, true, true,
        ${s.propertyType !== "single_room"}, ${s.propertyType !== "single_room"},
        ${s.propertyType !== "single_room"}, ${s.propertyType === "house_2br"},
        true, ${s.propertyType !== "single_room"},
        now() - interval '5 days', now() - interval '2 hours'
      )
      returning id
    `;
    let order = 0;
    for (const name of s.media) {
      await sql`
        insert into listing_media (listing_id, cloudinary_public_id, secure_url, sort_order)
        values (${row.id}, ${name.replace(/\.[^.]+$/, "")}, ${photo(name)}, ${order})
      `;
      order += 1;
    }
    console.log(`Inserted: ${s.title}`);
  }
  console.log("Seed complete.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
