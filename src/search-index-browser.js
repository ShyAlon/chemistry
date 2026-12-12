import serialized from 'virtual:search-index';
import {unpackSearchIndex} from './search-index-codec.js';
let cache;
export default function getSearchIndex(){
 return cache??=unpackSearchIndex(serialized);
}
