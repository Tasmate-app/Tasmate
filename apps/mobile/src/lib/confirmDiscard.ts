import { Alert } from 'react-native';

/** 未保存の入力があるフォームを閉じる前に破棄確認を表示する */
export function confirmDiscard(onDiscard: () => void): void {
  Alert.alert('入力内容を破棄しますか？', '入力した内容は保存されません。', [
    { text: '編集を続ける', style: 'cancel' },
    { text: '破棄する', style: 'destructive', onPress: onDiscard },
  ]);
}
