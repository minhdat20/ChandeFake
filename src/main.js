import './styles/main.css';
import { initCubeFields } from './engines/cubeField.js';
import { initPosterStack } from './engines/posterStack.js';
import { initButterfly } from './engines/butterfly.js';
import { initGlassBubble } from './engines/glassBubble.js';
import {
  initPreloader,
  initHeroCards,
  initHeroTileBurst,
  initRecapPreview,
  initLandCutouts,
  initRingCanvases
} from './engines/canvasArt.js';
import { initScrollExperience } from './modules/scrollFx.js';
import { initUI } from './modules/ui.js';
import { initRouter } from './modules/router.js';

window.addEventListener('DOMContentLoaded', () => {
  initPreloader();
  initCubeFields();
  initHeroCards();
  initHeroTileBurst();
  initRecapPreview();
  initLandCutouts();
  initGlassBubble();
  initRingCanvases();
  initPosterStack();
  initButterfly();

  const lenis = initScrollExperience();
  const { closeMenu, closeModal, openModal } = initUI(lenis);
  initRouter({ lenis, closeMenu, closeModal, openModal });
});
