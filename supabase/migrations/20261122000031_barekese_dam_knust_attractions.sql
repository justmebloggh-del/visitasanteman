-- Two Ashanti attractions found on a tour operator's site (beyondthereturn.com) that we did not have. Only the places are
-- taken from there: the wording is our own, no photographs are used, and no coordinates, hours or fees are recorded.
-- Both load as unpublished drafts for an editor to check. (Bonwire and Kejetia Market, also listed there, already exist.)

insert into attractions (slug, name, summary, description, category_id, administrative_area_id, status, verification_status, access_status,
                         source_organisation, source_url, researched_at, research_notes)
select v.slug, v.name, v.summary, v.description,
       (select id from attraction_categories where slug = v.cat),
       (select id from administrative_areas where slug = v.area),
       'draft', 'research_identified', 'unknown', v.source_org, v.source_url, current_date, v.note
from (values
 ('barekese-dam', 'Barekese Dam',
  'Dam on the Ofin River that is a main source of Kumasi''s water.',
  'The Barekese Dam holds back the Ofin River and supplies much of the drinking water for Kumasi. It is working water infrastructure, so check that visits are allowed before you travel.',
  'natural', 'atwima-nwabiagya-north',
  'Wikipedia; MyJoyOnline',
  'https://en.wikipedia.org/wiki/Barekese_Dam',
  'Confirm with Ghana Water Limited whether the public may visit, where they may go and whether photography is allowed. Confirm the district. Wikipedia gives construction as 1965 to 1969 (not used in the text). Do not publish as a visitor attraction until access is confirmed.'),
 ('knust-campus', 'KNUST Campus',
  'The campus of the Kwame Nkrumah University of Science and Technology in Kumasi.',
  'The Kwame Nkrumah University of Science and Technology grew out of the Kumasi College of Technology, which opened in 1952, and became a university in 1961. It is a working campus: visitors should respect teaching and student life.',
  null, null,
  'Kwame Nkrumah University of Science and Technology',
  'https://www.knust.edu.gh/about',
  'Check the founding dates against the university''s own history page. Confirm visitor access, any entry rules, and details of the botanical garden. Choose the district and a category. The university also has an Education record.')
) as v(slug, name, summary, description, cat, area, source_org, source_url, note)
on conflict (slug) do nothing;
