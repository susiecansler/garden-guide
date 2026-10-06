/**
 * Plant photos in public/plants/<id>.jpg, all from Wikimedia Commons under free licenses.
 * Most CC licenses require crediting the photographer, so every photo shown on the page
 * gets a credit line in the footer.
 */
export interface PhotoCredit {
  artist: string;
  license: string;
  source: string;
}

export const PHOTO_CREDITS: Record<string, PhotoCredit> = {
  spinach: { artist: "Rasbak", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Spinazie_vrouwelijke_plant_(Spinacia_oleracea_female_plant).jpg" },
  radish: { artist: "Jengod", license: "Public domain", source: "https://commons.wikimedia.org/wiki/File:Radish_3371103037_4ab07db0bf_o.jpg" },
  lettuce: { artist: "GT1976", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:2018-06-18_(109)_Lactuca_sativa_(garden_lettuce)_at_Bichlh%C3%A4usl_in_Frankenfels,_Austria.jpg" },
  kale: { artist: "Rasbak", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Boerenkool.jpg" },
  bush_beans: { artist: "Dinesh Valke", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Castor_bean_plant_(371550056).jpg" },
  tomato: { artist: "Softeis", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Tomato_je.jpg" },
  basil: { artist: "David J. Stang", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Ocimum_basilicum_8zz.jpg" },
  garlic: { artist: "Christian Ries", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Allium_sativum_garden.jpg" },
  purple_coneflower: { artist: "Eric Hunt", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Echinacea_purpurea_Grandview_Prairie.jpg" },
  black_eyed_susan: { artist: "Krzysztof Ziarnek, Kenraiz", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Rudbeckia_hirta_kz03.jpg" },
  butterfly_weed: { artist: "Eric Hunt", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Asclepias_tuberosa_interior.jpg" },
  bee_balm: { artist: "Alex Abair", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Monarda_didyma_inflorescence_and_upper_cauline_leaves.jpg" },
  yarrow: { artist: "SAplants", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Achillea_millefolium_(bright).jpg" },
  zinnia: { artist: "Ermell", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Zinnienbl%C3%BCte_Zinnia_elegans_stack15_20190722-RM-7222254.jpg" },
  cosmos: { artist: "Joydeep", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Cosmos_bipinnatus_pink,_Burdwan,_West_Bengal,_India_10_01_2013.jpg" },
  sunflower: { artist: "George Chernilevsky", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Sunflower_head_2026_G1.jpg" },
  daffodil: { artist: "Marius Vassnes", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Yellow_Narcissus_(daffodil)_close_up.jpg" },
  tulip: { artist: "Dina L", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:%D7%A6%D7%91%D7%A2%D7%95%D7%A0%D7%99%D7%9D.JPG" },
  lavender: { artist: "Andrey Butko", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Lavandula_angustifolia_in_Sedovo_1.jpg" },
  sedum_autumn_joy: { artist: "David J. Stang", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Sedum_spectabile_Autumn_Joy_5zz.jpg" },
  russian_sage: { artist: "Rationalobserver", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Russian_sage_by_RO_IV.jpg" },
  hosta: { artist: "Qwertzy2", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Hosta_Bressingham_Blue.JPG" },
  crabgrass: { artist: "Rasbak", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Harig_vingergras_plant_(Digitaria_sanguinalis).jpg" },
  dandelion: { artist: "Petar Milošević", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Crepidinae_sp._(Slovenia).jpg" },
  creeping_charlie: { artist: "Ivar Leidus", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Glechoma_hederacea_-_Keila.jpg" },
  chickweed: { artist: "Kaldari", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Kaldari_Stellaria_media_01.jpg" },
  nutsedge: { artist: "Mike Wilcox", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Cyperus_esculentus_L._(AM_AK301430-1),_white_background.jpg" },
  bindweed: { artist: "Krzysztof Golik", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Convolvulus_arvensis_in_Aveyron_(2).jpg" },
  purslane: { artist: "Tyler Ekholm", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Common_Purslane,_United_States_imported_from_iNaturalist_photo_541953905.jpg" },
};
