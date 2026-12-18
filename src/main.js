import {load,readCampaign} from './core/state.js';
import {Game} from './core/game.js';
import {ui,render} from './ui/render.js';
import {bindListeners} from './ui/listeners.js';

ui.g = new Game();
// 只有玩家選擇讀檔時才還原，保留選國畫面。
bindListeners({
    loadLocal: () => load(localStorage,Game),
    loadFile: text => readCampaign(text,Game)
});
render();
