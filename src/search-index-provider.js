import {collectDocs} from './search-documents.js';
import {createSearchIndex} from './search-index.js';
let cache;
export default function getSearchIndex(){return cache??=createSearchIndex(collectDocs())}
