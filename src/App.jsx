import React, { useState, useEffect } from 'react';
import './App.css';

const initialBoard = [
  ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
  ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
  ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
];

const pieceSymbols = {
  'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟',
  'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙'
};

function App() {
  const [board, setBoard] = useState(initialBoard);
  const [turn, setTurn] = useState('white');
  const [selected, setSelected] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [moves, setMoves] = useState([]);
  const [whiteTimer, setWhiteTimer] = useState(600);
  const [blackTimer, setBlackTimer] = useState(600);
  const [gameOver, setGameOver] = useState('');
  
  // History for Undo
  const [history, setHistory] = useState([]);
  
  // Captured Pieces
  const [whiteCaptured, setWhiteCaptured] = useState([]);
  const [blackCaptured, setBlackCaptured] = useState([]);

  // Castling rights: [whiteKingMoved, whiteQRookMoved, whiteKRookMoved, blackKingMoved, blackQRookMoved, blackKRookMoved]
  const [castlingRights, setCastlingRights] = useState([false, false, false, false, false, false]);
  
  // En passant target square [row, col]
  const [enPassantTarget, setEnPassantTarget] = useState(null);

  useEffect(() => {
    if (gameOver) return;
    const interval = setInterval(() => {
      if (turn === 'white') {
        setWhiteTimer(prev => {
          if (prev <= 1) setGameOver('Black wins on time!');
          return prev - 1;
        });
      } else {
        setBlackTimer(prev => {
          if (prev <= 1) setGameOver('White wins on time!');
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [turn, gameOver]);

  const isWhite = (p) => p && p === p.toUpperCase();
  const isBlack = (p) => p && p === p.toLowerCase();

  const getMovesForPiece = (b, r, c, piece, currentEnPassant) => {
    const moves = [];
    const dirs = {
      'r': [[0,1], [0,-1], [1,0], [-1,0]],
      'b': [[1,1], [1,-1], [-1,1], [-1,-1]],
      'q': [[0,1], [0,-1], [1,0], [-1,0], [1,1], [1,-1], [-1,1], [-1,-1]],
      'k': [[0,1], [0,-1], [1,0], [-1,0], [1,1], [1,-1], [-1,1], [-1,-1]],
      'n': [[-2,-1], [-2,1], [-1,-2], [-1,2], [1,-2], [1,2], [2,-1], [2,1]]
    };

    const type = piece.toLowerCase();
    
    if (type === 'p') {
      const dir = isWhite(piece) ? -1 : 1;
      const startRow = isWhite(piece) ? 6 : 1;
      
      // move forward 1
      if (r + dir >= 0 && r + dir < 8 && b[r + dir][c] === '') {
        moves.push([r + dir, c]);
        // move forward 2
        if (r === startRow && b[r + dir * 2][c] === '') {
          moves.push([r + dir * 2, c]);
        }
      }
      // captures
      if (r + dir >= 0 && r + dir < 8) {
        if (c - 1 >= 0 && b[r + dir][c - 1] !== '' && isWhite(piece) !== isWhite(b[r + dir][c - 1])) {
          moves.push([r + dir, c - 1]);
        }
        if (c + 1 < 8 && b[r + dir][c + 1] !== '' && isWhite(piece) !== isWhite(b[r + dir][c + 1])) {
          moves.push([r + dir, c + 1]);
        }
        // en passant
        if (currentEnPassant) {
          if (r + dir === currentEnPassant[0] && c - 1 === currentEnPassant[1]) moves.push([r + dir, c - 1]);
          if (r + dir === currentEnPassant[0] && c + 1 === currentEnPassant[1]) moves.push([r + dir, c + 1]);
        }
      }
    } else if (type === 'n' || type === 'k') {
      const steps = dirs[type];
      for (let i = 0; i < steps.length; i++) {
        const nr = r + steps[i][0];
        const nc = c + steps[i][1];
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const target = b[nr][nc];
          if (target === '' || isWhite(piece) !== isWhite(target)) {
            moves.push([nr, nc]);
          }
        }
      }
    } else {
      const steps = dirs[type];
      for (let i = 0; i < steps.length; i++) {
        let nr = r + steps[i][0];
        let nc = c + steps[i][1];
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const target = b[nr][nc];
          if (target === '') {
            moves.push([nr, nc]);
          } else {
            if (isWhite(piece) !== isWhite(target)) moves.push([nr, nc]);
            break;
          }
          nr += steps[i][0];
          nc += steps[i][1];
        }
      }
    }
    return moves;
  };

  const isKingInCheck = (b, color) => {
    let kingR = -1, kingC = -1;
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const p = b[i][j];
        if (p !== '' && p.toLowerCase() === 'k' && (color === 'white' ? isWhite(p) : isBlack(p))) {
          kingR = i; kingC = j;
        }
      }
    }
    
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const p = b[i][j];
        if (p !== '' && (color === 'white' ? isBlack(p) : isWhite(p))) {
          const enemyMoves = getMovesForPiece(b, i, j, p, null); // don't care about en passant for check detection
          for (let m = 0; m < enemyMoves.length; m++) {
            if (enemyMoves[m][0] === kingR && enemyMoves[m][1] === kingC) return true;
          }
        }
      }
    }
    return false;
  };

  const getFullLegalMoves = (b, r, c, piece, currentCastling, currentEnPassant) => {
    const rawMoves = getMovesForPiece(b, r, c, piece, currentEnPassant);
    const safeMoves = [];
    
    const myColor = isWhite(piece) ? 'white' : 'black';

    for (let i = 0; i < rawMoves.length; i++) {
      const move = rawMoves[i];
      const tempBoard = b.map(row => [...row]);
      tempBoard[move[0]][move[1]] = piece;
      tempBoard[r][c] = '';
      
      // handle en passant simulation
      if (piece.toLowerCase() === 'p' && c !== move[1] && b[move[0]][move[1]] === '') {
        tempBoard[r][move[1]] = ''; // remove captured pawn
      }
      
      if (!isKingInCheck(tempBoard, myColor)) {
        safeMoves.push(move);
      }
    }

    // Castling logic
    if (piece.toLowerCase() === 'k' && !isKingInCheck(b, myColor)) {
      const row = isWhite(piece) ? 7 : 0;
      const kMoved = isWhite(piece) ? currentCastling[0] : currentCastling[3];
      const qRookMoved = isWhite(piece) ? currentCastling[1] : currentCastling[4];
      const kRookMoved = isWhite(piece) ? currentCastling[2] : currentCastling[5];
      
      if (!kMoved) {
        // kingside
        if (!kRookMoved && b[row][5] === '' && b[row][6] === '') {
          let safe = true;
          for (let col = 5; col <= 6; col++) {
            const tBoard = b.map(row => [...row]);
            tBoard[row][col] = piece;
            tBoard[r][c] = '';
            if (isKingInCheck(tBoard, myColor)) safe = false;
          }
          if (safe) safeMoves.push([row, 6]);
        }
        // queenside
        if (!qRookMoved && b[row][1] === '' && b[row][2] === '' && b[row][3] === '') {
          let safe = true;
          for (let col = 2; col <= 3; col++) {
            const tBoard = b.map(row => [...row]);
            tBoard[row][col] = piece;
            tBoard[r][c] = '';
            if (isKingInCheck(tBoard, myColor)) safe = false;
          }
          if (safe) safeMoves.push([row, 2]);
        }
      }
    }

    return safeMoves;
  };

  const handleUndo = () => {
    if (history.length === 0 || gameOver) return;
    const lastState = history[history.length - 1];
    setBoard(lastState.board);
    setTurn(lastState.turn);
    setMoves(lastState.moves);
    setWhiteTimer(lastState.whiteTimer);
    setBlackTimer(lastState.blackTimer);
    setWhiteCaptured(lastState.whiteCaptured);
    setBlackCaptured(lastState.blackCaptured);
    setCastlingRights(lastState.castlingRights);
    setEnPassantTarget(lastState.enPassantTarget);
    setHistory(history.slice(0, -1));
    setSelected(null);
    setLegalMoves([]);
  };

  const handleSquareClick = (r, c) => {
    if (gameOver) return;
    
    const piece = board[r][c];
    
    if (selected) {
      const [sr, sc] = selected;
      
      if (piece && ((turn === 'white' && isWhite(piece)) || (turn === 'black' && isBlack(piece)))) {
        setSelected([r, c]);
        setLegalMoves(getFullLegalMoves(board, r, c, piece, castlingRights, enPassantTarget));
        return;
      }
      
      const isLegal = legalMoves.some(m => m[0] === r && m[1] === c);
      if (isLegal) {
        // Save history
        setHistory([...history, {
          board: board.map(row => [...row]),
          turn,
          moves: [...moves],
          whiteTimer,
          blackTimer,
          whiteCaptured: [...whiteCaptured],
          blackCaptured: [...blackCaptured],
          castlingRights: [...castlingRights],
          enPassantTarget: enPassantTarget ? [...enPassantTarget] : null
        }]);

        const p = board[sr][sc];
        const newBoard = board.map(row => [...row]);
        newBoard[r][c] = p;
        newBoard[sr][sc] = '';
        
        let newWhiteCap = [...whiteCaptured];
        let newBlackCap = [...blackCaptured];
        let capStr = '';
        
        // standard capture
        if (board[r][c] !== '') {
          capStr = 'x';
          if (isWhite(p)) newWhiteCap.push(board[r][c]);
          else newBlackCap.push(board[r][c]);
        }

        // en passant capture
        if (p.toLowerCase() === 'p' && c !== sc && board[r][c] === '') {
          capStr = 'x';
          const capturedPawn = newBoard[sr][c];
          if (isWhite(p)) newWhiteCap.push(capturedPawn);
          else newBlackCap.push(capturedPawn);
          newBoard[sr][c] = ''; 
        }

        // update en passant target
        let newEp = null;
        if (p.toLowerCase() === 'p' && Math.abs(r - sr) === 2) {
          newEp = [(r + sr) / 2, c];
        }
        
        // promotion
        let promStr = '';
        if (p.toLowerCase() === 'p' && (r === 0 || r === 7)) {
          let promChoice = prompt("Promote to (Q, R, B, N):", "Q");
          if (!promChoice || !['Q','R','B','N'].includes(promChoice.toUpperCase())) promChoice = 'Q';
          newBoard[r][c] = turn === 'white' ? promChoice.toUpperCase() : promChoice.toLowerCase();
          promStr = '=' + promChoice.toUpperCase();
        }

        // castling execution
        let castleStr = '';
        let newCastling = [...castlingRights];
        if (p.toLowerCase() === 'k') {
          if (isWhite(p)) newCastling[0] = true;
          else newCastling[3] = true;
          
          if (c - sc === 2) {
            // kingside
            newBoard[r][5] = newBoard[r][7];
            newBoard[r][7] = '';
            castleStr = 'O-O';
          } else if (sc - c === 2) {
            // queenside
            newBoard[r][3] = newBoard[r][0];
            newBoard[r][0] = '';
            castleStr = 'O-O-O';
          }
        }
        if (p.toLowerCase() === 'r') {
          if (isWhite(p)) {
            if (sc === 0) newCastling[1] = true;
            if (sc === 7) newCastling[2] = true;
          } else {
            if (sc === 0) newCastling[4] = true;
            if (sc === 7) newCastling[5] = true;
          }
        }
        
        const file = String.fromCharCode(97 + c);
        const rank = 8 - r;
        const originFile = String.fromCharCode(97 + sc);
        
        let moveStr = castleStr;
        if (!castleStr) {
          let pieceName = p.toUpperCase();
          if (pieceName === 'P') {
            moveStr = capStr ? `${originFile}x${file}${rank}${promStr}` : `${file}${rank}${promStr}`;
          } else {
            moveStr = `${pieceName}${capStr}${file}${rank}`;
          }
        }
        
        const nextTurn = turn === 'white' ? 'black' : 'white';
        let isCheck = isKingInCheck(newBoard, nextTurn);
        
        let hasAnyMoves = false;
        for (let i = 0; i < 8; i++) {
          for (let j = 0; j < 8; j++) {
            const tempP = newBoard[i][j];
            if (tempP !== '' && (nextTurn === 'white' ? isWhite(tempP) : isBlack(tempP))) {
              if (getFullLegalMoves(newBoard, i, j, tempP, newCastling, newEp).length > 0) {
                hasAnyMoves = true;
              }
            }
          }
        }
        
        if (isCheck && !hasAnyMoves) {
          moveStr += '#';
          setGameOver(`${turn === 'white' ? 'White' : 'Black'} wins by Checkmate!`);
        } else if (!isCheck && !hasAnyMoves) {
          setGameOver('Stalemate!');
        } else if (isCheck) {
          moveStr += '+';
        }
        
        setMoves([...moves, moveStr]);
        setBoard(newBoard);
        setTurn(nextTurn);
        setSelected(null);
        setLegalMoves([]);
        setWhiteCaptured(newWhiteCap);
        setBlackCaptured(newBlackCap);
        setCastlingRights(newCastling);
        setEnPassantTarget(newEp);
      } else {
        setSelected(null);
        setLegalMoves([]);
      }
    } else {
      if (piece && ((turn === 'white' && isWhite(piece)) || (turn === 'black' && isBlack(piece)))) {
        setSelected([r, c]);
        setLegalMoves(getFullLegalMoves(board, r, c, piece, castlingRights, enPassantTarget));
      }
    }
  };

  const formatTime = (s) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <div>
      <h1 className="title">Chess Game</h1>
      
      <div className="main-container">
        <div>
          <h2>Black Timer: {formatTime(blackTimer)}</h2>
          <div className="captured">Captured by White: {whiteCaptured.map(p => pieceSymbols[p]).join(' ')}</div>
          
          {gameOver && <h3 className="gameover">{gameOver}</h3>}
          
          <div className="board">
            {board.map((row, r) => (
              <div key={r} className="row">
                {row.map((piece, c) => {
                  const isLight = (r + c) % 2 === 0;
                  const isSelected = selected && selected[0] === r && selected[1] === c;
                  const isLegal = legalMoves.some(m => m[0] === r && m[1] === c);
                  
                  let squareClass = isLight ? 'square light' : 'square dark';
                  if (isSelected) squareClass += ' selected';
                  if (isLegal) squareClass += ' legal';
                  
                  return (
                    <div 
                      key={c} 
                      className={squareClass}
                      onClick={() => handleSquareClick(r, c)}
                    >
                      <span className={isWhite(piece) ? 'white-p' : 'black-p'}>
                        {pieceSymbols[piece] || ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <h2>White Timer: {formatTime(whiteTimer)}</h2>
          <div className="captured">Captured by Black: {blackCaptured.map(p => pieceSymbols[p]).join(' ')}</div>
          
          <button onClick={handleUndo} disabled={history.length === 0 || gameOver !== ''}>Undo Last Move</button>
        </div>
        
        <div className="sidebar">
          <h3>Moves</h3>
          <ul>
            {moves.map((m, i) => (
              <li key={i}>{i%2===0 ? Math.floor(i/2)+1 + '. ' : ''}{m}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;
