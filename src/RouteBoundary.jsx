import React from 'react';
import {bidiElement} from './bidi-display.js';

// Keep the shared navigation usable if a page chunk cannot be downloaded.
// Recovery is explicit: never reload a learner's work automatically.
export class RouteBoundary extends React.Component{
 state={error:false};
 static getDerivedStateFromError(){return {error:true}}
 componentDidUpdate(previous){
  if(this.state.error&&previous.route!==this.props.route)this.setState({error:false});
 }
 render(){
  if(this.state.error)return <main role="alert"><p>לא ניתן לטעון את העמוד. בדקו את החיבור ונסו שוב.</p><button type="button" onClick={()=>location.reload()}>טעינה מחדש</button></main>;
  return this.props.children;
 }
}
