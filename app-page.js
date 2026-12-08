import { CONFIG } from './config.js';
import { iniciarTour } from './tour.js';
document.querySelector('[data-texto="versaoApp"]').textContent = CONFIG.versaoApp;
iniciarTour();
