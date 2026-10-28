import React from 'react';
import text from 'src/constants/text';
import { Wrap } from './styles';
import { NextButton } from 'src/shared/NextButton';

export const IntoxicationInfo = () => {
  const description = text.INFO_DESCRIPTION.split(';').filter((item) => !!item);

  return (
    <>
      <Wrap>
        {description.map((item) => (
          <div key={item}>{item};</div>
        ))}
      </Wrap>

      <NextButton />
    </>
  );
};
