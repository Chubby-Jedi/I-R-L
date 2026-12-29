// The colors offered for clothes, armor, wings and horns. The picker beside them reaches every other color.
export const SWATCHES = Object.entries({
  Chalk: '#f7f2ea', Silver: '#c3cad8', Steel: '#8492ac', Slate: '#535e78', Charcoal: '#363946', Black: '#1b1a22',
  Cream: '#f3dfb4', Sand: '#d6b57c', Tan: '#b58450', Leather: '#8a5531', Chestnut: '#653423', Coffee: '#402520',
  Rose: '#f59ab8', Pink: '#ee5f9c', Magenta: '#c62f86', Berry: '#87205f', Coral: '#f7806a', Red: '#d83a40', Crimson: '#a01f35', Wine: '#64182f',
  Peach: '#fbb98a', Orange: '#f0822c', Copper: '#c25c2c', Rust: '#8f3b22', Butter: '#ffe48a', Gold: '#f2b32e', Bronze: '#b27a24', Olive: '#7b7a2c',
  Mint: '#92e6bd', Lime: '#9acb3a', Green: '#46a04c', Emerald: '#1c7c56', Forest: '#1f4f38', Teal: '#209a96', Aqua: '#58d3dc', Sky: '#73bdf5',
  Azure: '#3585e6', Royal: '#2a50bd', Navy: '#1f2c63', Lavender: '#bda0f2', Violet: '#8550d2', Purple: '#582a93', Indigo: '#38246b', Plum: '#6d2f63',
}).map(([name, hex]) => ({ name, hex }));
