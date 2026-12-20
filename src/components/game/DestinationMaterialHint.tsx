import { characterMaterialDefinitions } from '@tasmate/core';
import type { Destination } from '../../types/index';

interface DestinationMaterialHintProps {
  destination: Destination | undefined;
}

/** 派遣先で抽選対象になるキャラクター専用素材を表示する */
export function DestinationMaterialHint({ destination }: DestinationMaterialHintProps) {
  if (destination?.materialCharacterId === undefined) return null;
  const definitions = characterMaterialDefinitions(destination.materialCharacterId);
  if (definitions.length === 0) return null;

  return (
    <p className="list-item__meta">
      専用素材：
      {definitions.map((definition, index) => (
        <span key={definition.id}>
          {index > 0 ? ' / ' : ''}
          <span aria-hidden="true">{definition.icon}</span> {definition.name}
        </span>
      ))}
      （どちらか1個）
    </p>
  );
}
