# Base Dino Tx Runner

Мини-игра в стиле Chrome Dino, где при каждом прыжке отправляется транзакция в сеть **Base**.

## Как запустить

```bash
python3 -m http.server 4173
```

Откройте `http://localhost:4173`.

## Смарт-контракт

UI ожидает контракт с методом:

```solidity
function recordJump() external;
```

Пример контракта:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract DinoJumpRecorder {
    event Jump(address indexed player, uint256 timestamp);

    function recordJump() external {
        emit Jump(msg.sender, block.timestamp);
    }
}
```

> Важно: если вы отправляете транзакцию на каждый прыжок, пользователь будет подтверждать и оплачивать каждую операцию (газ).
