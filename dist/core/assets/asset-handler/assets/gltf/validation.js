"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateGlTf = validateGlTf;
const fs_1 = __importDefault(require("fs"));
const gltf_validator_1 = require("gltf-validator");
async function validateGlTf(gltfFilePath, assetPath) {
    const validationOptions = {
        uri: gltfFilePath,
        ignoredIssues: [],
        severityOverrides: {
            NON_RELATIVE_URI: 2 /* Severity.Information */,
            UNDECLARED_EXTENSION: 1 /* Severity.Warning */,
            ACCESSOR_TOTAL_OFFSET_ALIGNMENT: 2 /* Severity.Information */,
        },
    };
    const isGlb = gltfFilePath.endsWith('.glb');
    // For some gltf(fbx2glTf exported), the gltf-validator may emit `invalid JSON` error.
    // We should read the string by self.
    const report = await (isGlb
        ? (0, gltf_validator_1.validateBytes)(Uint8Array.from(fs_1.default.readFileSync(gltfFilePath)), validationOptions)
        : (0, gltf_validator_1.validateString)(fs_1.default.readFileSync(gltfFilePath).toString()));
    // Remove specified errors.
    const ignoredMessages = report.issues.messages.filter((message) => {
        if (message.code === 'VALUE_NOT_IN_RANGE' &&
            /\/accessors\/\d+\/count/.test(message.pointer) &&
            message.message === 'Value 0 is out of range.') {
            // Babylon exporter
            return true;
        }
        if (message.code === 'ROTATION_NON_UNIT' && /\/nodes\/\d+\/rotation/.test(message.pointer)) {
            // Babylon exporter
            return true;
        }
        return false;
    });
    for (const message of ignoredMessages) {
        switch (message.severity) {
            case 0 /* Severity.Error */:
                --report.issues.numErrors;
                break;
            case 1 /* Severity.Warning */:
                --report.issues.numInfos;
                break;
        }
        console.debug(`glTf-validator issue(from ${assetPath}) ${JSON.stringify(message)} is ignored.`);
        report.issues.messages.splice(report.issues.messages.indexOf(message), 1);
    }
    const strintfyMessages = (severity) => {
        return JSON.stringify(report.issues.messages.filter((message) => message.severity === severity), undefined, 2);
    };
    if (report.issues.numErrors !== 0) {
        console.debug(`File ${assetPath} contains errors, ` +
            'this may cause problem unexpectly, ' +
            'please fix them: ' +
            '\n' +
            `${strintfyMessages(0 /* Severity.Error */)}\n`);
        // throw new Error(`Bad glTf format ${assetPath}.`);
    }
    else if (report.issues.numWarnings !== 0) {
        console.debug(`File ${assetPath} contains warnings, ` +
            'the result may be not what you want, ' +
            'please fix them if possible: ' +
            '\n' +
            `${strintfyMessages(1 /* Severity.Warning */)}\n`);
    }
    else if (report.issues.numHints !== 0 || report.issues.numInfos !== 0) {
        console.debug(`Logs from ${assetPath}:` + '\n' + `${strintfyMessages(2 /* Severity.Information */)}\n`);
    }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidmFsaWRhdGlvbi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uLy4uL3NyYy9jb3JlL2Fzc2V0cy9hc3NldC1oYW5kbGVyL2Fzc2V0cy9nbHRmL3ZhbGlkYXRpb24udHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7QUFHQSxvQ0F5RUM7QUE1RUQsNENBQW9CO0FBQ3BCLG1EQUE0RjtBQUVyRixLQUFLLFVBQVUsWUFBWSxDQUFDLFlBQW9CLEVBQUUsU0FBaUI7SUFDdEUsTUFBTSxpQkFBaUIsR0FBc0I7UUFDekMsR0FBRyxFQUFFLFlBQVk7UUFDakIsYUFBYSxFQUFFLEVBQUU7UUFDakIsaUJBQWlCLEVBQUU7WUFDZixnQkFBZ0IsOEJBQXNCO1lBQ3RDLG9CQUFvQiwwQkFBa0I7WUFDdEMsK0JBQStCLDhCQUFzQjtTQUN4RDtLQUNKLENBQUM7SUFDRixNQUFNLEtBQUssR0FBRyxZQUFZLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDO0lBQzVDLHNGQUFzRjtJQUN0RixxQ0FBcUM7SUFDckMsTUFBTSxNQUFNLEdBQUcsTUFBTSxDQUFDLEtBQUs7UUFDdkIsQ0FBQyxDQUFDLElBQUEsOEJBQWEsRUFBQyxVQUFVLENBQUMsSUFBSSxDQUFDLFlBQUUsQ0FBQyxZQUFZLENBQUMsWUFBWSxDQUFDLENBQUMsRUFBRSxpQkFBaUIsQ0FBQztRQUNsRixDQUFDLENBQUMsSUFBQSwrQkFBYyxFQUFDLFlBQUUsQ0FBQyxZQUFZLENBQUMsWUFBWSxDQUFDLENBQUMsUUFBUSxFQUFFLENBQUMsQ0FBQyxDQUFDO0lBRWhFLDJCQUEyQjtJQUMzQixNQUFNLGVBQWUsR0FBRyxNQUFNLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQyxPQUFPLEVBQUUsRUFBRTtRQUM5RCxJQUNJLE9BQU8sQ0FBQyxJQUFJLEtBQUssb0JBQW9CO1lBQ3JDLHlCQUF5QixDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsT0FBTyxDQUFDO1lBQy9DLE9BQU8sQ0FBQyxPQUFPLEtBQUssMEJBQTBCLEVBQ2hELENBQUM7WUFDQyxtQkFBbUI7WUFDbkIsT0FBTyxJQUFJLENBQUM7UUFDaEIsQ0FBQztRQUNELElBQUksT0FBTyxDQUFDLElBQUksS0FBSyxtQkFBbUIsSUFBSSx3QkFBd0IsQ0FBQyxJQUFJLENBQUMsT0FBTyxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUM7WUFDekYsbUJBQW1CO1lBQ25CLE9BQU8sSUFBSSxDQUFDO1FBQ2hCLENBQUM7UUFDRCxPQUFPLEtBQUssQ0FBQztJQUNqQixDQUFDLENBQUMsQ0FBQztJQUNILEtBQUssTUFBTSxPQUFPLElBQUksZUFBZSxFQUFFLENBQUM7UUFDcEMsUUFBUSxPQUFPLENBQUMsUUFBUSxFQUFFLENBQUM7WUFDdkI7Z0JBQ0ksRUFBRSxNQUFNLENBQUMsTUFBTSxDQUFDLFNBQVMsQ0FBQztnQkFDMUIsTUFBTTtZQUNWO2dCQUNJLEVBQUUsTUFBTSxDQUFDLE1BQU0sQ0FBQyxRQUFRLENBQUM7Z0JBQ3pCLE1BQU07UUFDZCxDQUFDO1FBQ0QsT0FBTyxDQUFDLEtBQUssQ0FBQyw2QkFBNkIsU0FBUyxLQUFLLElBQUksQ0FBQyxTQUFTLENBQUMsT0FBTyxDQUFDLGNBQWMsQ0FBQyxDQUFDO1FBQ2hHLE1BQU0sQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxNQUFNLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUM7SUFDOUUsQ0FBQztJQUVELE1BQU0sZ0JBQWdCLEdBQUcsQ0FBQyxRQUFnQixFQUFFLEVBQUU7UUFDMUMsT0FBTyxJQUFJLENBQUMsU0FBUyxDQUNqQixNQUFNLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQyxPQUFPLEVBQUUsRUFBRSxDQUFDLE9BQU8sQ0FBQyxRQUFRLEtBQUssUUFBUSxDQUFDLEVBQ3pFLFNBQVMsRUFDVCxDQUFDLENBQ0osQ0FBQztJQUNOLENBQUMsQ0FBQztJQUNGLElBQUksTUFBTSxDQUFDLE1BQU0sQ0FBQyxTQUFTLEtBQUssQ0FBQyxFQUFFLENBQUM7UUFDaEMsT0FBTyxDQUFDLEtBQUssQ0FDVCxRQUFRLFNBQVMsb0JBQW9CO1lBQ2pDLHFDQUFxQztZQUNyQyxtQkFBbUI7WUFDbkIsSUFBSTtZQUNKLEdBQUcsZ0JBQWdCLHdCQUFnQixJQUFJLENBQzlDLENBQUM7UUFDRixvREFBb0Q7SUFDeEQsQ0FBQztTQUFNLElBQUksTUFBTSxDQUFDLE1BQU0sQ0FBQyxXQUFXLEtBQUssQ0FBQyxFQUFFLENBQUM7UUFDekMsT0FBTyxDQUFDLEtBQUssQ0FDVCxRQUFRLFNBQVMsc0JBQXNCO1lBQ25DLHVDQUF1QztZQUN2QywrQkFBK0I7WUFDL0IsSUFBSTtZQUNKLEdBQUcsZ0JBQWdCLDBCQUFrQixJQUFJLENBQ2hELENBQUM7SUFDTixDQUFDO1NBQU0sSUFBSSxNQUFNLENBQUMsTUFBTSxDQUFDLFFBQVEsS0FBSyxDQUFDLElBQUksTUFBTSxDQUFDLE1BQU0sQ0FBQyxRQUFRLEtBQUssQ0FBQyxFQUFFLENBQUM7UUFDdEUsT0FBTyxDQUFDLEtBQUssQ0FBQyxhQUFhLFNBQVMsR0FBRyxHQUFHLElBQUksR0FBRyxHQUFHLGdCQUFnQiw4QkFBc0IsSUFBSSxDQUFDLENBQUM7SUFDcEcsQ0FBQztBQUNMLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgZnMgZnJvbSAnZnMnO1xuaW1wb3J0IHsgU2V2ZXJpdHksIHZhbGlkYXRlQnl0ZXMsIHZhbGlkYXRlU3RyaW5nLCBWYWxpZGF0aW9uT3B0aW9ucyB9IGZyb20gJ2dsdGYtdmFsaWRhdG9yJztcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHZhbGlkYXRlR2xUZihnbHRmRmlsZVBhdGg6IHN0cmluZywgYXNzZXRQYXRoOiBzdHJpbmcpIHtcbiAgICBjb25zdCB2YWxpZGF0aW9uT3B0aW9uczogVmFsaWRhdGlvbk9wdGlvbnMgPSB7XG4gICAgICAgIHVyaTogZ2x0ZkZpbGVQYXRoLFxuICAgICAgICBpZ25vcmVkSXNzdWVzOiBbXSxcbiAgICAgICAgc2V2ZXJpdHlPdmVycmlkZXM6IHtcbiAgICAgICAgICAgIE5PTl9SRUxBVElWRV9VUkk6IFNldmVyaXR5LkluZm9ybWF0aW9uLFxuICAgICAgICAgICAgVU5ERUNMQVJFRF9FWFRFTlNJT046IFNldmVyaXR5Lldhcm5pbmcsXG4gICAgICAgICAgICBBQ0NFU1NPUl9UT1RBTF9PRkZTRVRfQUxJR05NRU5UOiBTZXZlcml0eS5JbmZvcm1hdGlvbixcbiAgICAgICAgfSxcbiAgICB9O1xuICAgIGNvbnN0IGlzR2xiID0gZ2x0ZkZpbGVQYXRoLmVuZHNXaXRoKCcuZ2xiJyk7XG4gICAgLy8gRm9yIHNvbWUgZ2x0ZihmYngyZ2xUZiBleHBvcnRlZCksIHRoZSBnbHRmLXZhbGlkYXRvciBtYXkgZW1pdCBgaW52YWxpZCBKU09OYCBlcnJvci5cbiAgICAvLyBXZSBzaG91bGQgcmVhZCB0aGUgc3RyaW5nIGJ5IHNlbGYuXG4gICAgY29uc3QgcmVwb3J0ID0gYXdhaXQgKGlzR2xiXG4gICAgICAgID8gdmFsaWRhdGVCeXRlcyhVaW50OEFycmF5LmZyb20oZnMucmVhZEZpbGVTeW5jKGdsdGZGaWxlUGF0aCkpLCB2YWxpZGF0aW9uT3B0aW9ucylcbiAgICAgICAgOiB2YWxpZGF0ZVN0cmluZyhmcy5yZWFkRmlsZVN5bmMoZ2x0ZkZpbGVQYXRoKS50b1N0cmluZygpKSk7XG5cbiAgICAvLyBSZW1vdmUgc3BlY2lmaWVkIGVycm9ycy5cbiAgICBjb25zdCBpZ25vcmVkTWVzc2FnZXMgPSByZXBvcnQuaXNzdWVzLm1lc3NhZ2VzLmZpbHRlcigobWVzc2FnZSkgPT4ge1xuICAgICAgICBpZiAoXG4gICAgICAgICAgICBtZXNzYWdlLmNvZGUgPT09ICdWQUxVRV9OT1RfSU5fUkFOR0UnICYmXG4gICAgICAgICAgICAvXFwvYWNjZXNzb3JzXFwvXFxkK1xcL2NvdW50Ly50ZXN0KG1lc3NhZ2UucG9pbnRlcikgJiZcbiAgICAgICAgICAgIG1lc3NhZ2UubWVzc2FnZSA9PT0gJ1ZhbHVlIDAgaXMgb3V0IG9mIHJhbmdlLidcbiAgICAgICAgKSB7XG4gICAgICAgICAgICAvLyBCYWJ5bG9uIGV4cG9ydGVyXG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAobWVzc2FnZS5jb2RlID09PSAnUk9UQVRJT05fTk9OX1VOSVQnICYmIC9cXC9ub2Rlc1xcL1xcZCtcXC9yb3RhdGlvbi8udGVzdChtZXNzYWdlLnBvaW50ZXIpKSB7XG4gICAgICAgICAgICAvLyBCYWJ5bG9uIGV4cG9ydGVyXG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgfSk7XG4gICAgZm9yIChjb25zdCBtZXNzYWdlIG9mIGlnbm9yZWRNZXNzYWdlcykge1xuICAgICAgICBzd2l0Y2ggKG1lc3NhZ2Uuc2V2ZXJpdHkpIHtcbiAgICAgICAgICAgIGNhc2UgU2V2ZXJpdHkuRXJyb3I6XG4gICAgICAgICAgICAgICAgLS1yZXBvcnQuaXNzdWVzLm51bUVycm9ycztcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgU2V2ZXJpdHkuV2FybmluZzpcbiAgICAgICAgICAgICAgICAtLXJlcG9ydC5pc3N1ZXMubnVtSW5mb3M7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgZ2xUZi12YWxpZGF0b3IgaXNzdWUoZnJvbSAke2Fzc2V0UGF0aH0pICR7SlNPTi5zdHJpbmdpZnkobWVzc2FnZSl9IGlzIGlnbm9yZWQuYCk7XG4gICAgICAgIHJlcG9ydC5pc3N1ZXMubWVzc2FnZXMuc3BsaWNlKHJlcG9ydC5pc3N1ZXMubWVzc2FnZXMuaW5kZXhPZihtZXNzYWdlKSwgMSk7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RyaW50ZnlNZXNzYWdlcyA9IChzZXZlcml0eTogbnVtYmVyKSA9PiB7XG4gICAgICAgIHJldHVybiBKU09OLnN0cmluZ2lmeShcbiAgICAgICAgICAgIHJlcG9ydC5pc3N1ZXMubWVzc2FnZXMuZmlsdGVyKChtZXNzYWdlKSA9PiBtZXNzYWdlLnNldmVyaXR5ID09PSBzZXZlcml0eSksXG4gICAgICAgICAgICB1bmRlZmluZWQsXG4gICAgICAgICAgICAyLFxuICAgICAgICApO1xuICAgIH07XG4gICAgaWYgKHJlcG9ydC5pc3N1ZXMubnVtRXJyb3JzICE9PSAwKSB7XG4gICAgICAgIGNvbnNvbGUuZGVidWcoXG4gICAgICAgICAgICBgRmlsZSAke2Fzc2V0UGF0aH0gY29udGFpbnMgZXJyb3JzLCBgICtcbiAgICAgICAgICAgICAgICAndGhpcyBtYXkgY2F1c2UgcHJvYmxlbSB1bmV4cGVjdGx5LCAnICtcbiAgICAgICAgICAgICAgICAncGxlYXNlIGZpeCB0aGVtOiAnICtcbiAgICAgICAgICAgICAgICAnXFxuJyArXG4gICAgICAgICAgICAgICAgYCR7c3RyaW50ZnlNZXNzYWdlcyhTZXZlcml0eS5FcnJvcil9XFxuYCxcbiAgICAgICAgKTtcbiAgICAgICAgLy8gdGhyb3cgbmV3IEVycm9yKGBCYWQgZ2xUZiBmb3JtYXQgJHthc3NldFBhdGh9LmApO1xuICAgIH0gZWxzZSBpZiAocmVwb3J0Lmlzc3Vlcy5udW1XYXJuaW5ncyAhPT0gMCkge1xuICAgICAgICBjb25zb2xlLmRlYnVnKFxuICAgICAgICAgICAgYEZpbGUgJHthc3NldFBhdGh9IGNvbnRhaW5zIHdhcm5pbmdzLCBgICtcbiAgICAgICAgICAgICAgICAndGhlIHJlc3VsdCBtYXkgYmUgbm90IHdoYXQgeW91IHdhbnQsICcgK1xuICAgICAgICAgICAgICAgICdwbGVhc2UgZml4IHRoZW0gaWYgcG9zc2libGU6ICcgK1xuICAgICAgICAgICAgICAgICdcXG4nICtcbiAgICAgICAgICAgICAgICBgJHtzdHJpbnRmeU1lc3NhZ2VzKFNldmVyaXR5Lldhcm5pbmcpfVxcbmAsXG4gICAgICAgICk7XG4gICAgfSBlbHNlIGlmIChyZXBvcnQuaXNzdWVzLm51bUhpbnRzICE9PSAwIHx8IHJlcG9ydC5pc3N1ZXMubnVtSW5mb3MgIT09IDApIHtcbiAgICAgICAgY29uc29sZS5kZWJ1ZyhgTG9ncyBmcm9tICR7YXNzZXRQYXRofTpgICsgJ1xcbicgKyBgJHtzdHJpbnRmeU1lc3NhZ2VzKFNldmVyaXR5LkluZm9ybWF0aW9uKX1cXG5gKTtcbiAgICB9XG59XG4iXX0=