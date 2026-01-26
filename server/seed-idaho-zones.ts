import { db } from "./db";
import { burnZones, userRoles } from "@shared/schema";
import { eq } from "drizzle-orm";

const ADMIN_USER_ID = "39727967";

const idahoZipCodes = [
  "83201", "83202", "83203", "83204", "83209", "83210", "83211", "83212", "83213", "83214",
  "83215", "83217", "83218", "83220", "83221", "83223", "83226", "83227", "83228", "83232",
  "83233", "83234", "83235", "83236", "83237", "83238", "83239", "83241", "83243", "83244",
  "83245", "83246", "83250", "83251", "83252", "83253", "83254", "83255", "83261", "83262",
  "83263", "83271", "83272", "83274", "83276", "83277", "83278", "83281", "83283", "83285",
  "83286", "83287", "83301", "83302", "83311", "83312", "83313", "83314", "83316", "83318",
  "83320", "83321", "83322", "83323", "83324", "83325", "83327", "83328", "83330", "83332",
  "83333", "83334", "83335", "83336", "83337", "83338", "83340", "83341", "83342", "83344",
  "83346", "83347", "83348", "83349", "83350", "83352", "83353", "83354", "83355", "83401",
  "83402", "83404", "83406", "83420", "83421", "83422", "83423", "83424", "83425", "83427",
  "83428", "83429", "83431", "83433", "83434", "83435", "83436", "83438", "83440", "83442",
  "83443", "83444", "83445", "83446", "83448", "83449", "83450", "83451", "83452", "83454",
  "83455", "83460", "83462", "83463", "83464", "83465", "83466", "83467", "83468", "83469",
  "83501", "83520", "83522", "83523", "83524", "83525", "83526", "83530", "83533", "83535",
  "83536", "83537", "83539", "83540", "83541", "83542", "83543", "83544", "83545", "83546",
  "83547", "83548", "83549", "83552", "83553", "83554", "83555", "83602", "83604", "83605",
  "83607", "83610", "83611", "83612", "83615", "83616", "83617", "83619", "83622", "83623",
  "83624", "83626", "83627", "83628", "83629", "83630", "83631", "83632", "83633", "83634",
  "83636", "83637", "83638", "83639", "83641", "83642", "83643", "83644", "83645", "83646",
  "83647", "83648", "83650", "83651", "83654", "83655", "83656", "83657", "83660", "83661",
  "83666", "83669", "83670", "83671", "83672", "83676", "83677", "83680", "83686", "83687",
  "83701", "83702", "83703", "83704", "83705", "83706", "83709", "83712", "83713", "83714",
  "83716", "83801", "83802", "83803", "83804", "83805", "83806", "83808", "83809", "83810",
  "83811", "83812", "83813", "83814", "83815", "83821", "83822", "83823", "83824", "83825",
  "83826", "83827", "83830", "83832", "83833", "83834", "83835", "83836", "83837", "83839",
  "83840", "83841", "83842", "83843", "83844", "83845", "83846", "83847", "83848", "83849",
  "83850", "83851", "83852", "83854", "83855", "83856", "83857", "83858", "83860", "83861",
  "83864", "83866", "83867", "83868", "83869", "83870", "83871", "83872", "83873", "83874",
  "83876", "83877"
];

const zipToCountyMap: Record<string, string> = {
  "83201": "Bannock", "83202": "Bannock", "83203": "Bannock", "83204": "Bannock", "83209": "Bannock",
  "83210": "Power", "83211": "Bingham", "83212": "Power", "83213": "Butte", "83214": "Bannock",
  "83215": "Bingham", "83217": "Caribou", "83218": "Bingham", "83220": "Bear Lake", "83221": "Bingham",
  "83223": "Franklin", "83226": "Custer", "83227": "Custer", "83228": "Franklin", "83232": "Franklin",
  "83233": "Bear Lake", "83234": "Oneida", "83235": "Lemhi", "83236": "Bingham", "83237": "Franklin",
  "83238": "Bear Lake", "83239": "Bear Lake", "83241": "Caribou", "83243": "Oneida", "83244": "Butte",
  "83245": "Bingham", "83246": "Caribou", "83250": "Bannock", "83251": "Custer", "83252": "Oneida",
  "83253": "Lemhi", "83254": "Bear Lake", "83255": "Custer", "83261": "Bear Lake", "83262": "Bingham",
  "83263": "Franklin", "83271": "Power", "83272": "Franklin", "83274": "Bingham", "83276": "Caribou",
  "83277": "Power", "83278": "Valley", "83281": "Oneida", "83283": "Oneida", "83285": "Caribou",
  "83286": "Franklin", "83287": "Bear Lake",
  "83301": "Twin Falls", "83302": "Owyhee", "83311": "Cassia", "83312": "Cassia", "83313": "Blaine",
  "83314": "Gooding", "83316": "Twin Falls", "83318": "Cassia", "83320": "Camas", "83321": "Twin Falls",
  "83322": "Camas", "83323": "Cassia", "83324": "Gooding", "83325": "Twin Falls", "83327": "Camas",
  "83328": "Twin Falls", "83330": "Jerome", "83332": "Gooding", "83333": "Blaine", "83334": "Twin Falls",
  "83335": "Jerome", "83336": "Minidoka", "83337": "Camas", "83338": "Jerome", "83340": "Blaine",
  "83341": "Twin Falls", "83342": "Cassia", "83344": "Minidoka", "83346": "Cassia", "83347": "Minidoka",
  "83348": "Lincoln", "83349": "Lincoln", "83350": "Minidoka", "83352": "Lincoln", "83353": "Blaine",
  "83354": "Blaine", "83355": "Gooding",
  "83401": "Bonneville", "83402": "Bonneville", "83404": "Bonneville", "83406": "Bonneville",
  "83420": "Fremont", "83421": "Madison", "83422": "Teton", "83423": "Clark", "83424": "Teton",
  "83425": "Jefferson", "83427": "Bonneville", "83428": "Bonneville", "83429": "Fremont",
  "83431": "Jefferson", "83433": "Fremont", "83434": "Jefferson", "83435": "Jefferson",
  "83436": "Fremont", "83438": "Fremont", "83440": "Madison", "83442": "Jefferson", "83443": "Jefferson",
  "83444": "Jefferson", "83445": "Fremont", "83446": "Clark", "83448": "Bonneville", "83449": "Bonneville",
  "83450": "Butte", "83451": "Fremont", "83452": "Teton", "83454": "Bonneville", "83455": "Teton",
  "83460": "Madison", "83462": "Lemhi", "83463": "Lemhi", "83464": "Lemhi", "83465": "Lemhi",
  "83466": "Lemhi", "83467": "Lemhi", "83468": "Lemhi", "83469": "Lemhi",
  "83501": "Nez Perce", "83520": "Clearwater", "83522": "Idaho", "83523": "Lewis", "83524": "Nez Perce",
  "83525": "Idaho", "83526": "Idaho", "83530": "Idaho", "83533": "Idaho", "83535": "Latah",
  "83536": "Clearwater", "83537": "Latah", "83539": "Idaho", "83540": "Nez Perce", "83541": "Latah",
  "83542": "Idaho", "83543": "Lewis", "83544": "Clearwater", "83545": "Nez Perce", "83546": "Idaho",
  "83547": "Adams", "83548": "Lewis", "83549": "Adams", "83552": "Idaho", "83553": "Clearwater",
  "83554": "Idaho", "83555": "Lewis",
  "83602": "Boise", "83604": "Owyhee", "83605": "Canyon", "83607": "Canyon", "83610": "Washington",
  "83611": "Valley", "83612": "Adams", "83615": "Valley", "83616": "Ada", "83617": "Gem",
  "83619": "Gem", "83622": "Boise", "83623": "Elmore", "83624": "Owyhee", "83626": "Canyon",
  "83627": "Elmore", "83628": "Owyhee", "83629": "Boise", "83630": "Owyhee", "83631": "Boise",
  "83632": "Valley", "83633": "Elmore", "83634": "Ada", "83636": "Gem", "83637": "Valley",
  "83638": "Valley", "83639": "Owyhee", "83641": "Canyon", "83642": "Ada", "83643": "Washington",
  "83644": "Canyon", "83645": "Payette", "83646": "Ada", "83647": "Elmore", "83648": "Elmore",
  "83650": "Owyhee", "83651": "Canyon", "83654": "Adams", "83655": "Payette", "83656": "Gem",
  "83657": "Washington", "83660": "Canyon", "83661": "Payette", "83666": "Boise", "83669": "Ada",
  "83670": "Washington", "83671": "Idaho", "83672": "Washington", "83676": "Canyon", "83677": "Valley",
  "83680": "Ada", "83686": "Canyon", "83687": "Canyon",
  "83701": "Ada", "83702": "Ada", "83703": "Ada", "83704": "Ada", "83705": "Ada", "83706": "Ada",
  "83709": "Ada", "83712": "Ada", "83713": "Ada", "83714": "Ada", "83716": "Ada",
  "83801": "Kootenai", "83802": "Shoshone", "83803": "Bonner", "83804": "Bonner", "83805": "Boundary",
  "83806": "Latah", "83808": "Shoshone", "83809": "Bonner", "83810": "Benewah", "83811": "Bonner",
  "83812": "Benewah", "83813": "Bonner", "83814": "Kootenai", "83815": "Kootenai", "83821": "Bonner",
  "83822": "Bonner", "83823": "Latah", "83824": "Kootenai", "83825": "Bonner", "83826": "Boundary",
  "83827": "Latah", "83830": "Benewah", "83832": "Latah", "83833": "Kootenai", "83834": "Latah",
  "83835": "Kootenai", "83836": "Bonner", "83837": "Shoshone", "83839": "Kootenai", "83840": "Bonner",
  "83841": "Bonner", "83842": "Kootenai", "83843": "Latah", "83844": "Latah", "83845": "Boundary",
  "83846": "Shoshone", "83847": "Boundary", "83848": "Boundary", "83849": "Shoshone", "83850": "Shoshone",
  "83851": "Kootenai", "83852": "Bonner", "83854": "Kootenai", "83855": "Latah", "83856": "Bonner",
  "83857": "Latah", "83858": "Bonner", "83860": "Bonner", "83861": "Benewah", "83864": "Bonner",
  "83866": "Benewah", "83867": "Shoshone", "83868": "Shoshone", "83869": "Kootenai", "83870": "Latah",
  "83871": "Latah", "83872": "Latah", "83873": "Shoshone", "83874": "Shoshone", "83876": "Kootenai",
  "83877": "Latah"
};

export async function seedIdahoZones() {
  console.log("Starting Idaho zones seed...");
  
  const adminRole = await db.select().from(userRoles).where(eq(userRoles.userId, ADMIN_USER_ID)).limit(1);
  if (adminRole.length === 0) {
    console.log("Admin user role not found, creating...");
    await db.insert(userRoles).values({
      userId: ADMIN_USER_ID,
      role: "app_admin",
    });
  }

  const existingZones = await db.select().from(burnZones);
  const existingZipCodes = new Set<string>();
  existingZones.forEach(zone => {
    zone.zipCodes?.forEach(zip => existingZipCodes.add(zip));
  });

  const zonesToInsert: typeof burnZones.$inferInsert[] = [];
  
  for (const zipCode of idahoZipCodes) {
    if (existingZipCodes.has(zipCode)) {
      console.log(`Skipping ${zipCode} - already exists in a zone`);
      continue;
    }
    
    const county = zipToCountyMap[zipCode] || "Unknown";
    
    zonesToInsert.push({
      name: `${county} County - ${zipCode}`,
      description: `Burn zone for ZIP code ${zipCode} in ${county} County, Idaho`,
      county: county,
      state: "ID",
      zipCodes: [zipCode],
      status: "allowed",
      windSpeedThreshold: 15,
      humidityThreshold: 25,
      createdById: ADMIN_USER_ID,
    });
  }

  if (zonesToInsert.length > 0) {
    console.log(`Inserting ${zonesToInsert.length} new zones...`);
    
    const batchSize = 50;
    for (let i = 0; i < zonesToInsert.length; i += batchSize) {
      const batch = zonesToInsert.slice(i, i + batchSize);
      await db.insert(burnZones).values(batch);
      console.log(`Inserted batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(zonesToInsert.length / batchSize)}`);
    }
    
    console.log(`Successfully created ${zonesToInsert.length} Idaho burn zones assigned to thomasbro@gmail.com`);
  } else {
    console.log("No new zones to insert - all ZIP codes already covered");
  }

  return zonesToInsert.length;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedIdahoZones()
    .then((count) => {
      console.log(`Done! Created ${count} zones.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error("Error seeding zones:", err);
      process.exit(1);
    });
}
