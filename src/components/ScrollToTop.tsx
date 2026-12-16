import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Remember the last few scroll positions only for this tab.
const positions = new Map<string,number>();

export default function ScrollToTop() {
  const {key}=useLocation();
  const action=useNavigationType();
  useLayoutEffect(()=>{
    const previous=history.scrollRestoration;
    history.scrollRestoration="manual";
    const y=action==="POP" ? positions.get(key) ?? 0 : 0;
    window.scrollTo(0,y);
    return ()=>{
      positions.set(key,window.scrollY);
      if(positions.size>50) positions.delete(positions.keys().next().value!);
      history.scrollRestoration=previous;
    };
  },[key,action]);
  return null;
}
