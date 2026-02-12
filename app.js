const BASE_CHAIN_ID = 8453;
const ABI = ['function recordJump() external'];

const ui = {
  connectWallet: document.getElementById('connectWallet'),
  saveContract: document.getElementById('saveContract'),
  contractAddress: document.getElementById('contractAddress'),
  status: document.getElementById('status'),
  score: document.getElementById('score'),
  jumpCount: document.getElementById('jumpCount'),
  game: document.getElementById('game'),
  dino: document.getElementById('dino'),
  obstacle: document.getElementById('obstacle'),
};

let provider;
let signer;
let contract;
let player = '';
let score = 0;
let jumpCount = 0;
let isJumping = false;
let obstacleX = 100;
let speed = 0.7;

const savedAddress = localStorage.getItem('baseDinoContract');
if (savedAddress) {
  ui.contractAddress.value = savedAddress;
}

function setStatus(text) {
  ui.status.textContent = text;
}

async function ensureBaseNetwork() {
  const network = await provider.getNetwork();
  if (Number(network.chainId) === BASE_CHAIN_ID) return;

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: '0x2105' }],
    });
  } catch (error) {
    if (error.code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: '0x2105',
            chainName: 'Base Mainnet',
            nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://mainnet.base.org'],
            blockExplorerUrls: ['https://basescan.org'],
          },
        ],
      });
    } else {
      throw error;
    }
  }
}

function configureContract() {
  const address = ui.contractAddress.value.trim();
  if (!ethers.isAddress(address)) {
    contract = undefined;
    return false;
  }
  contract = new ethers.Contract(address, ABI, signer);
  return true;
}

async function connect() {
  if (!window.ethereum) {
    setStatus('Установите Web3-кошелёк (например MetaMask)');
    return;
  }

  provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send('eth_requestAccounts', []);
  await ensureBaseNetwork();
  signer = await provider.getSigner();
  player = await signer.getAddress();

  const ok = configureContract();
  setStatus(ok ? `Подключено: ${player.slice(0, 6)}...${player.slice(-4)}` : 'Подключено. Укажите корректный адрес контракта');
}

ui.connectWallet.addEventListener('click', () => {
  connect().catch((e) => setStatus(`Ошибка подключения: ${e.shortMessage || e.message}`));
});

ui.saveContract.addEventListener('click', () => {
  localStorage.setItem('baseDinoContract', ui.contractAddress.value.trim());
  if (signer) {
    const ok = configureContract();
    setStatus(ok ? 'Контракт сохранён' : 'Невалидный адрес контракта');
  }
});

async function sendJumpTransaction() {
  if (!contract) {
    setStatus('Сначала подключите кошелёк и настройте контракт');
    return;
  }

  setStatus('Подтвердите транзакцию в кошельке...');
  const tx = await contract.recordJump();
  setStatus(`Tx отправлена: ${tx.hash.slice(0, 10)}...`);
  await tx.wait();
  jumpCount += 1;
  ui.jumpCount.textContent = String(jumpCount);
  setStatus('Транзакция подтверждена ✅');
}

function jump() {
  if (isJumping) return;
  isJumping = true;
  ui.dino.classList.add('jumping');

  sendJumpTransaction().catch((e) => {
    setStatus(`Tx ошибка: ${e.shortMessage || e.message}`);
  });

  setTimeout(() => {
    ui.dino.classList.remove('jumping');
    isJumping = false;
  }, 520);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    event.preventDefault();
    jump();
  }
});

function gameLoop() {
  obstacleX -= speed;
  if (obstacleX < -8) {
    obstacleX = 102;
    score += 1;
    speed = Math.min(1.8, speed + 0.03);
    ui.score.textContent = String(score);
  }

  ui.obstacle.style.right = `${100 - obstacleX}%`;

  const dinoBottom = isJumping ? 125 : 16;
  const obstacleNearDino = obstacleX < 16 && obstacleX > 8;
  if (!isJumping && obstacleNearDino && dinoBottom < 40) {
    score = 0;
    speed = 0.7;
    ui.score.textContent = '0';
    setStatus('Столкновение! Продолжайте играть.');
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
