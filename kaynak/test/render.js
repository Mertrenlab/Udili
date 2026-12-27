const U=require('../udili.js'),fs=require('fs');const T=JSON.parse(fs.readFileSync(0));
console.log(JSON.stringify(T.map(t=>U.layout(U.encode(t).rows))))
