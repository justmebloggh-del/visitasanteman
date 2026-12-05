-- Bobiri Forest Reserve and Butterfly Sanctuary: visitor information from CSIR-FORIG (supplied by the site owner, December 2026),
-- replacing the shorter placeholder text loaded earlier. Each field changes only while it is still empty or still holds that
-- placeholder, so an editor's own wording is never overwritten. Status and verification are unchanged. The brief gives no
-- opening hours, fees or guide arrangements, so none are added: visitors are told to check with CSIR-FORIG.
update attractions
set summary = case when summary is null or summary like 'Forest reserve and butterfly sanctuary about 20 km%'
      then 'Forest trails, butterflies and birds near Kubease, off the Kumasi to Accra highway. Check with CSIR-FORIG for access and guided walks.' else summary end,
    description = case when description is null or description like 'A Forestry Research Institute centre with an arboretum%'
      then E'Bobiri Forest and Butterfly Sanctuary is reached via Kubease, off the Kumasi to Accra highway. Visitors can explore marked forest trails and look for butterflies and birds.\n\nCheck with CSIR-FORIG before you travel for the current access arrangements and guided walks.' else description end,
    directions = coalesce(directions, 'Near Kubease, off the Kumasi to Accra highway, Ashanti Region.'),
    visitor_guidelines = coalesce(visitor_guidelines, 'Check with CSIR-FORIG before you travel for current access arrangements and guided walks.'),
    activities = case when cardinality(activities) = 0 then array['Forest trails', 'Butterfly watching', 'Birdwatching'] else activities end,
    sources = coalesce(sources, 'Visitor information from CSIR-FORIG.')
where slug = 'bobiri-forest-reserve-and-butterfly-sanctuary';
