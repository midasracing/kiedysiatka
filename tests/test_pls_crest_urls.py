import unittest
from scripts.pls_crest_urls import crest_asset, is_hd, preserve_hd, preserve_match_crests

OLD = "https://www.tauronliga.pl/dl/724980/inline/scalecrop=100x100/d7e7c0/aluron_cmc.png"
HD = "https://www.tauronliga.pl/dl/724980/inline/scalex=300/673932/aluron_cmc.png"

class CrestTests(unittest.TestCase):
    def test_same_asset_retains_hd(self):
        self.assertEqual(crest_asset(OLD), crest_asset(HD))
        self.assertTrue(is_hd(HD))
        self.assertEqual(preserve_hd(OLD, HD), HD)

    def test_changed_asset_is_not_replaced(self):
        changed = OLD.replace("724980", "999999")
        self.assertEqual(preserve_hd(changed, HD), changed)

    def test_match_update(self):
        matches = [{"home_team_id": "2", "home_logo": OLD, "away_logo": ""}]
        preserve_match_crests(matches, {"teams": [{"id": 2, "logo": HD}]})
        self.assertEqual(matches[0]["home_logo"], HD)
