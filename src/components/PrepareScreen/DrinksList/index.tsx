import React, { useState } from 'react';
import IconButton from '@mui/material/IconButton';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

import text from 'src/constants/text';
import { Drink } from 'src/types';
import { useStore } from 'src/hooks/useStore';
import { removeDrink } from 'src/utils/removeDrink';
import { isSessionStart } from 'src/utils/sessionRecord';
import { formatDrinkTime } from 'src/utils/formatDrinkTime';
import { EditDrinkModal } from './EditDrinkModal';
import { Wrap, Item, Value, Empty, EditBtn } from './styles';

type Props = {
  // без рамки Description - для вставки в чужой контейнер (панель ассистента)
  isBare?: boolean;
};

export const DrinksList = ({ isBare = false }: Props) => {
  const drinks = useStore((state) => state.drinks);
  const [editingId, setEditingId] = useState<string | null>(null);

  // новые записи сверху; копия, чтобы не мутировать порядок хранения
  const sorted = [...drinks].sort((a, b) => b.timestamp - a.timestamp);
  const editedItem = drinks.find((item) => item.id === editingId) ?? null;

  const list = (
    <>
      {sorted.length === 0 ? (
        <Empty>{text.EMPTY_HISTORY}</Empty>
      ) : (
        sorted.map((item: Drink) => {
          const isStart = isSessionStart(item);

          return (
            <Item key={item.id}>
              <Value>
                {isStart
                  ? `${text.SESSION_START} - ${formatDrinkTime(item.timestamp)}`
                  : `${item.volume}L - ${item.strength}% - ${formatDrinkTime(item.timestamp)} - ${item.percentage}%`}
              </Value>

              <EditBtn
                aria-label={isStart ? text.EDIT_START_TIME_TITLE : text.EDIT_DRINK}
                onClick={() => setEditingId(item.id)}
              >
                <EditIcon />
              </EditBtn>

              {!isStart && (
                <IconButton color="error" aria-label={text.DELETE_DRINK} onClick={() => removeDrink(item.id)}>
                  <DeleteIcon />
                </IconButton>
              )}
            </Item>
          );
        })
      )}

      {editedItem && <EditDrinkModal item={editedItem} onClose={() => setEditingId(null)} />}
    </>
  );

  return isBare ? list : <Wrap>{list}</Wrap>;
};
