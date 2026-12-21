import React from "react";

const Image = ({
  src,
  alt,
  fill: _fill,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt={alt} {...props} />
);

export default Image;
