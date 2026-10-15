import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import GarageScene from './scenes/GarageScene.js';
import RaceScene from './scenes/RaceScene.js';
import SettingsScene from './scenes/SettingsScene.js';
import TuningScene from './scenes/TuningScene.js';
import TournamentScene from './scenes/TournamentScene.js';
import MultiplayerScene from './scenes/MultiplayerScene.js';

 const config = {
   type: Phaser.AUTO,
   width: window.innerWidth,
   height: window.innerHeight,
   backgroundColor: 0x000000,
   scale: {
     mode: Phaser.Scale.FIT,
     autoCenter: Phaser.Scale.CENTER_BOTH
   },
    scene: [BootScene, MenuScene, GarageScene, RaceScene, SettingsScene, TuningScene, TournamentScene, MultiplayerScene]
 };

 const game = new Phaser.Game(config);
 // Resize the game canvas when the window size changes
 window.addEventListener('resize', () => {
   const { innerWidth, innerHeight } = window;
   game.scale.resize(innerWidth, innerHeight);
 });
 // Workaround for browsers that block AudioContext autoplay.
 // Phaser creates its own AudioContext internally. We resume it after the first user gesture.
 const resumeAudio = () => {
   const audioCtx = game.sound.context;
   if (audioCtx && audioCtx.state === 'suspended') {
     audioCtx.resume();
   }
   // Remove listeners after first resume to avoid overhead
   document.removeEventListener('click', resumeAudio);
   document.removeEventListener('keydown', resumeAudio);
 };
 document.addEventListener('click', resumeAudio);
 document.addEventListener('keydown', resumeAudio);