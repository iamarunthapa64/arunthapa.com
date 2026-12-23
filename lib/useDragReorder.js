'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function useDragReorder({ items, setItems, type, onError }) {
  const router = useRouter();
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  const [orderStatus, setOrderStatus] = useState('');

  function getDragProps(index) {
    return {
      draggable: true,
      onDragStart: (e) => {
        setDragIndex(index);
        setOrderStatus('');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(index));
        }
      },
      onDragOver: (e) => {
        e.preventDefault();
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = 'move';
        }
        if (overIndex !== index) {
          setOverIndex(index);
        }
      },
      onDragLeave: () => {
        if (overIndex === index) {
          setOverIndex(null);
        }
      },
      onDrop: async (e) => {
        e.preventDefault();
        const fromIndex = dragIndex;
        setDragIndex(null);
        setOverIndex(null);

        if (fromIndex === null || fromIndex === index) return;

        const previous = items;
        const next = [...items];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(index, 0, moved);

        setItems(next);
        setOrderStatus('Saving order...');
        if (onError) onError('');

        try {
          const res = await fetch('/api/reorder', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type,
              orderedIds: next.map((item) => item._id),
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.error || 'Failed to save order.');
          }
          setOrderStatus('Order saved');
          router.refresh();
        } catch (err) {
          setItems(previous);
          setOrderStatus('');
          if (onError) onError(err?.message || 'Failed to save order.');
        }
      },
      onDragEnd: () => {
        setDragIndex(null);
        setOverIndex(null);
      },
    };
  }

  function getCardClass(index) {
    const classes = ['admin-card', 'admin-card-draggable'];
    if (dragIndex === index) classes.push('dragging');
    if (overIndex === index && dragIndex !== index) classes.push('drag-over');
    return classes.join(' ');
  }

  return {
    getDragProps,
    getCardClass,
    orderStatus,
  };
}
