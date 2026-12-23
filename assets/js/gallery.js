/*
  The gallery on the home page reads its pictures from this list.

  To add a picture:
    1. Put a web-sized JPG or WebP (about 1600 px wide, under ~400 KB) in
       assets/img/gallery/sky/   for space pictures, or
       assets/img/gallery/screen/ for film posters.
    2. Add a line below with its path and a short caption.

  Pictures you add appear first in each reel. Until a poster is added,
  the film reel shows typographic cards for my favourite films.
*/
window.GALLERY = {
  // Original posters in assets/img/posters/ (id.webp and id-sm.webp)
  posters: [
    { id: 'trip-to-the-moon', caption: 'A Trip to the Moon (1902), redrawn' },
    { id: 'last-photon', caption: 'The Last Photon' },
    { id: 'sherlock-jr', caption: 'Sherlock Jr. (1924), redrawn' },
    { id: 'many-worlds', caption: 'Many Worlds' },
    { id: 'metropolis', caption: 'Metropolis (1927), redrawn' },
    { id: 'schrodinger', caption: "Schrödinger's Cat" },
    { id: 'caligari', caption: 'The Cabinet of Dr. Caligari (1920), redrawn' },
    { id: 'butterfly', caption: 'The Butterfly Effect: a real Lorenz attractor' },
    { id: 'lost-world', caption: 'The Lost World (1925), redrawn' },
    { id: 'dark-matter', caption: 'Dark Matter: a real gravity simulation' },
    { id: 'nosferatu', caption: 'Nosferatu (1922), redrawn' },
    { id: 'overfit', caption: '99% Accuracy' },
    { id: 'critical', caption: 'Critical Temperature: a real Ising simulation' },
    { id: 'double-slit', caption: 'The Double Slit: a computed wave pattern' },
    { id: 'local-minimum', caption: 'Local Minimum' },
    { id: 'pvalue', caption: 'p = 0.049' }
  ],
  sky: [
    // { src: 'assets/img/gallery/sky/andromeda.jpg', caption: 'Andromeda, M31' },
  ],
  screen: [
    { src: 'assets/img/gallery/screen/grand-budapest-sm.webp', big: 'assets/img/gallery/screen/grand-budapest.webp', caption: 'The Grand Budapest Hotel (2014)' },
    { src: 'assets/img/gallery/screen/sing-street-sm.webp', big: 'assets/img/gallery/screen/sing-street.webp', caption: 'Sing Street (2016)' },
    { src: 'assets/img/gallery/screen/asteroid-city-sm.webp', big: 'assets/img/gallery/screen/asteroid-city.webp', caption: 'Asteroid City (2023)' },
  ]
};
