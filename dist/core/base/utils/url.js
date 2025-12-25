"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDocUrl = getDocUrl;
const urls = {
    manual: 'https://docs.cocos.com/creator/manual/zh/',
    api: 'https://docs.cocos.com/creator/api/zh/'
};
/**
 * 快捷获取文档路径
 * @param relativeUrl
 * @param type
 */
function getDocUrl(relativeUrl, type = 'manual') {
    if (!relativeUrl) {
        return '';
    }
    return new URL(relativeUrl, urls[type]).href;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidXJsLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vc3JjL2NvcmUvYmFzZS91dGlscy91cmwudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7QUFVQSw4QkFLQztBQWRELE1BQU0sSUFBSSxHQUFHO0lBQ1QsTUFBTSxFQUFFLDJDQUEyQztJQUNuRCxHQUFHLEVBQUUsd0NBQXdDO0NBQ2hELENBQUE7QUFDRDs7OztHQUlHO0FBQ0gsU0FBZ0IsU0FBUyxDQUFDLFdBQW1CLEVBQUUsT0FBeUIsUUFBUTtJQUM1RSxJQUFJLENBQUMsV0FBVyxFQUFFLENBQUM7UUFDZixPQUFPLEVBQUUsQ0FBQztJQUNkLENBQUM7SUFDRCxPQUFPLElBQUksR0FBRyxDQUFDLFdBQVcsRUFBRSxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUM7QUFDakQsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIlxuY29uc3QgdXJscyA9IHtcbiAgICBtYW51YWw6ICdodHRwczovL2RvY3MuY29jb3MuY29tL2NyZWF0b3IvbWFudWFsL3poLycsXG4gICAgYXBpOiAnaHR0cHM6Ly9kb2NzLmNvY29zLmNvbS9jcmVhdG9yL2FwaS96aC8nXG59XG4vKipcbiAqIOW/q+aNt+iOt+WPluaWh+aho+i3r+W+hFxuICogQHBhcmFtIHJlbGF0aXZlVXJsIFxuICogQHBhcmFtIHR5cGUgXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXREb2NVcmwocmVsYXRpdmVVcmw6IHN0cmluZywgdHlwZTogJ21hbnVhbCcgfCAnYXBpJyA9ICdtYW51YWwnKTogc3RyaW5nIHtcbiAgICBpZiAoIXJlbGF0aXZlVXJsKSB7XG4gICAgICAgIHJldHVybiAnJztcbiAgICB9XG4gICAgcmV0dXJuIG5ldyBVUkwocmVsYXRpdmVVcmwsIHVybHNbdHlwZV0pLmhyZWY7XG59XG4iXX0=