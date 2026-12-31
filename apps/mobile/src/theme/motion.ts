import { Easing } from 'react-native';
import { easingBezier } from './tokens';

const [x1, y1, x2, y2] = easingBezier.pop;

/** Web の `--ease-pop` と同じ、オーバーシュートしない到着カーブ。 */
export const arrivalEasing = Easing.bezier(x1, y1, x2, y2);
