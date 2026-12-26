-- Short visitor descriptions for three published attractions that had none. Every statement below comes from the named sources,
-- written in our own words. Filled only while the description is empty, so nothing an editor wrote is overwritten.
-- Not included: hours, fees or contacts that the sources do not state.

update attractions set
  summary = 'Fomena, in Adansi North, is where the 1874 treaty ending the Third Anglo-Ashanti War was agreed.',
  description = 'Fomena is a small town and the capital of the Adansi North District, and the seat of the paramount chief of the Adansi traditional council. It is known as the place where the Treaty of Fomena was agreed in February 1874, after British forces had taken Kumasi. By its terms the Asante kingdom agreed to pay 50,000 ounces of gold, gave up claims over Assin, Akim, Adanse, Denkyira and Elmina, agreed to halt human sacrifice, and promised to keep the road from Kumasi to the River Pra open for trade. Some sources give the date as around March rather than 13 February. The sources we read describe no monument, museum or marked site in the town, so ask locally, or at the Adansi traditional council, about what can be seen before you travel.',
  sources = 'Wikipedia (Treaty of Fomena; Fomena); UK Parliament treaties database (Treaty of Peace between Great Britain and Ashantee). Not checked by the Adansi traditional council.',
  source_organisation = coalesce(source_organisation, 'Wikipedia; UK Parliament treaties database'),
  source_url = coalesce(source_url, 'https://en.wikipedia.org/wiki/Treaty_of_Fomena'),
  researched_at = coalesce(researched_at, current_date)
where slug = 'treaty-of-fomena-fomena' and description is null;

update attractions set
  summary = 'Kente weaving town in Kwabre East, long called the royal weaving village of the Asantehene.',
  description = 'Adanwomase is a kente weaving town in the Kwabre East Municipal District, about 19 km north of Kumasi on the Mampong road. Around 5,000 people live there and roughly half of them work in kente production. The town is described as the royal weaving village for the Asantehene. Visits start at the Visitor Centre, where a guide can be arranged. The weaving tour takes about an hour: you try thread spinning, warping and weaving, and visit the kente and craft shops. A village tour (about 45 minutes) takes in the chief''s palace, a traditional healer''s shrine, an old house said to be over 300 years old, a cocoa farm and a forest shrine. A culinary tour and an evening of drumming and dancing can be arranged in advance, as can longer workshops with master weavers. The visitor centre can arrange homestays or camping. Hotels are in Ejisu and Kumasi.',
  opening_hours = '7 am to 6 pm daily, as listed by Visit Ghana (April 2025). Confirm before you go.',
  sources = 'Visit Ghana, Adanwomse Kente Village page (April 2025); Wikipedia (Adanwomase). No fees are stated in the sources.',
  source_organisation = coalesce(source_organisation, 'Ghana Tourism Authority (Visit Ghana)'),
  source_url = coalesce(source_url, 'https://visitghana.com/adanwomse-kente-village/'),
  researched_at = coalesce(researched_at, current_date)
where slug = 'adanwomase-kente-weaving' and description is null;

update attractions set
  summary = 'A rocky outcrop with a historical cave near Gyadam, in the Asante Akim South area.',
  description = 'Gyadam is one of the six traditional councils of the Asante Akim South Municipal area. The district''s own profile lists a rocky outcrop with a historical cave at Gyadam among its ecotourism assets. We found no published details of the cave''s history, its exact location, how to reach it, opening times or fees, so please ask the Gyadam traditional council or the district assembly before planning a visit.',
  sources = 'Asante Akim South Municipal Assembly profile on ghanadistricts.com (undated).',
  source_organisation = coalesce(source_organisation, 'Asante Akim South Municipal Assembly'),
  source_url = coalesce(source_url, 'https://ghanadistricts.com/Home/LinkDataDistrict/8263'),
  researched_at = coalesce(researched_at, current_date)
where slug = 'gyadam-historical-cave' and description is null;
