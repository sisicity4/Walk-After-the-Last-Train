import './style.css';
import { startGame } from './game';

const mountNode = document.querySelector<HTMLDivElement>('#app');

if (!mountNode) {
  throw new Error('アプリのマウント先が見つかりません。');
}

startGame(mountNode);
