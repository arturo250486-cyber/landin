# Modas Escobar: landing page

Landing page de atacado feminino para lojistas e revendedores. É uma página só, em HTML, sem nada para instalar.

## Arquivos

- `index.html`: a página inteira (texto, estilo e o script do WhatsApp).
- `logo.svg`: a logomarca com o Bull Terrier (Rodolfo). Também é o ícone da aba do navegador.

## Como trocar o WhatsApp

No fim do `index.html`, mude estas duas linhas:

```js
var WHATS_NUMERO = "5511946414500";
var WHATS_MENSAGEM = "Oi, Anselmo! Vi o site da Modas Escobar e quero ver o estoque de hoje.";
```

Todos os botões da página passam a usar o número e a mensagem novos.

## Como colocar no ar

- **GitHub Pages:** em Settings > Pages, escolha a branch `main` e a pasta `/ (root)`.
- **Vercel ou Netlify:** importe este repositório. Não precisa de comando de build.

## Depoimentos

Na seção "Nossos compromissos com você" há um comentário marcando onde colar os depoimentos reais de clientes quando chegarem.
