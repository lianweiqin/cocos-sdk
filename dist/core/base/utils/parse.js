'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.compareVersion = compareVersion;
/**
 * return result of versionMax > versionMin，其中仅支持纯数字版本，最高支持三位数版本号：333.666.345
 * @example (3.6.2, 3.7.0) => false; (3.9.0, 3.8.0) => true; (3.8.0, 3.8.0) => false;
 * @param versionMax
 * @param versionMin
 * @param split
 */
function compareVersion(versionMax, versionMin, split = '.') {
    if (typeof versionMax !== 'string' || typeof versionMin !== 'string') {
        throw new Error(`invalid param: ${versionMax}, ${versionMin}`);
    }
    versionMax = versionMax.replace(split, '').padStart(3, '0');
    versionMin = versionMin.replace(split, '').padStart(3, '0');
    return Number(versionMax) > Number(versionMin);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicGFyc2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvY29yZS9iYXNlL3V0aWxzL3BhcnNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7QUFTYix3Q0FPQztBQWREOzs7Ozs7R0FNRztBQUNILFNBQWdCLGNBQWMsQ0FBQyxVQUFrQixFQUFFLFVBQWtCLEVBQUUsS0FBSyxHQUFHLEdBQUc7SUFDOUUsSUFBSSxPQUFPLFVBQVUsS0FBSyxRQUFRLElBQUksT0FBTyxVQUFVLEtBQUssUUFBUSxFQUFFLENBQUM7UUFDbkUsTUFBTSxJQUFJLEtBQUssQ0FBQyxrQkFBa0IsVUFBVSxLQUFLLFVBQVUsRUFBRSxDQUFDLENBQUM7SUFDbkUsQ0FBQztJQUNELFVBQVUsR0FBRyxVQUFVLENBQUMsT0FBTyxDQUFDLEtBQUssRUFBRSxFQUFFLENBQUMsQ0FBQyxRQUFRLENBQUMsQ0FBQyxFQUFFLEdBQUcsQ0FBQyxDQUFDO0lBQzVELFVBQVUsR0FBRyxVQUFVLENBQUMsT0FBTyxDQUFDLEtBQUssRUFBRSxFQUFFLENBQUMsQ0FBQyxRQUFRLENBQUMsQ0FBQyxFQUFFLEdBQUcsQ0FBQyxDQUFDO0lBQzVELE9BQU8sTUFBTSxDQUFDLFVBQVUsQ0FBQyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsQ0FBQztBQUNuRCxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiJ3VzZSBzdHJpY3QnO1xuXG4vKipcbiAqIHJldHVybiByZXN1bHQgb2YgdmVyc2lvbk1heCA+IHZlcnNpb25NaW7vvIzlhbbkuK3ku4XmlK/mjIHnuq/mlbDlrZfniYjmnKzvvIzmnIDpq5jmlK/mjIHkuInkvY3mlbDniYjmnKzlj7fvvJozMzMuNjY2LjM0NVxuICogQGV4YW1wbGUgKDMuNi4yLCAzLjcuMCkgPT4gZmFsc2U7ICgzLjkuMCwgMy44LjApID0+IHRydWU7ICgzLjguMCwgMy44LjApID0+IGZhbHNlO1xuICogQHBhcmFtIHZlcnNpb25NYXhcbiAqIEBwYXJhbSB2ZXJzaW9uTWluXG4gKiBAcGFyYW0gc3BsaXRcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXBhcmVWZXJzaW9uKHZlcnNpb25NYXg6IHN0cmluZywgdmVyc2lvbk1pbjogc3RyaW5nLCBzcGxpdCA9ICcuJykge1xuICAgIGlmICh0eXBlb2YgdmVyc2lvbk1heCAhPT0gJ3N0cmluZycgfHwgdHlwZW9mIHZlcnNpb25NaW4gIT09ICdzdHJpbmcnKSB7XG4gICAgICAgIHRocm93IG5ldyBFcnJvcihgaW52YWxpZCBwYXJhbTogJHt2ZXJzaW9uTWF4fSwgJHt2ZXJzaW9uTWlufWApO1xuICAgIH1cbiAgICB2ZXJzaW9uTWF4ID0gdmVyc2lvbk1heC5yZXBsYWNlKHNwbGl0LCAnJykucGFkU3RhcnQoMywgJzAnKTtcbiAgICB2ZXJzaW9uTWluID0gdmVyc2lvbk1pbi5yZXBsYWNlKHNwbGl0LCAnJykucGFkU3RhcnQoMywgJzAnKTtcbiAgICByZXR1cm4gTnVtYmVyKHZlcnNpb25NYXgpID4gTnVtYmVyKHZlcnNpb25NaW4pO1xufVxuIl19