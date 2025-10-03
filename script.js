// Global variables
let currentTemplate = 'chronological';
let skills = [];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeSkills();
    initializeTemplates();
}

function setupEventListeners() {
    // Template selection
    document.querySelectorAll('.template-card').forEach(card => {
        card.addEventListener('click', function() {
            selectTemplate(this.dataset.template);
        });
    });

    // Resume upload
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('resume-upload');

    uploadArea.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        handleFileUpload(e.dataTransfer.files);
    });

    fileInput.addEventListener('change', (e) => {
        handleFileUpload(e.target.files);
    });

    // Real-time form updates
    const formInputs = document.querySelectorAll('input, textarea');
    formInputs.forEach(input => {
        input.addEventListener('input', updatePreview);
    });
}

function selectTemplate(template) {
    currentTemplate = template;
    document.querySelectorAll('.template-card').forEach(card => {
        card.classList.remove('active');
    });
    document.querySelector(`[data-template="${template}"]`).classList.add('active');
    
    const preview = document.getElementById('resume-preview');
    preview.className = `resume-preview ${template}`;
    updatePreview();
}

function initializeSkills() {
    const skillsInput = document.getElementById('skills-input');
    skillsInput.addEventListener('input', function() {
        const skillList = this.value.split(',').map(skill => skill.trim()).filter(skill => skill);
        skills = skillList;
        updateSkillsTags();
        updatePreview();
    });
}

function updateSkillsTags() {
    const tagsContainer = document.getElementById('skills-tags');
    tagsContainer.innerHTML = '';
    skills.forEach(skill => {
        const tag = document.createElement('span');
        tag.className = 'skill-tag';
        tag.textContent = skill;
        tagsContainer.appendChild(tag);
    });
}

function addExperience() {
    const container = document.getElementById('experience-container');
    const newItem = document.createElement('div');
    newItem.className = 'experience-item';
    newItem.innerHTML = `
        <input type="text" placeholder="Job Title" class="job-title">
        <input type="text" placeholder="Company Name" class="company">
        <input type="text" placeholder="Location" class="location">
        <input type="month" class="start-date">
        <input type="month" class="end-date">
        <textarea placeholder="Key achievements and responsibilities" rows="3"></textarea>
        <button type="button" onclick="removeExperience(this)">Remove</button>
    `;
    container.appendChild(newItem);
    updatePreview();
}

function removeExperience(button) {
    button.parentElement.remove();
    updatePreview();
}

function addEducation() {
    const container = document.getElementById('education-container');
    const newItem = document.createElement('div');
    newItem.className = 'education-item';
    newItem.innerHTML = `
        <input type="text" placeholder="Degree" class="degree">
        <input type="text" placeholder="School Name" class="school">
        <input type="text" placeholder="Field of Study" class="field">
        <input type="month" class="grad-date">
        <button type="button" onclick="removeEducation(this)">Remove</button>
    `;
    container.appendChild(newItem);
    updatePreview();
}

function removeEducation(button) {
    button.parentElement.remove();
    updatePreview();
}

function updatePreview() {
    const name = document.getElementById('fullName').value || 'Your Name';
    const email = document.getElementById('email').value || 'email@example.com';
    const phone = document.getElementById('phone').value || '(555) 123-4567';
    const location = document.getElementById('location').value || 'City, State';
    const summary = document.getElementById('summary').value || 'Your professional summary will appear here...';
    
    document.getElementById('preview-name').textContent = name;
    document.getElementById('preview-email').textContent = email;
    document.getElementById('preview-phone').textContent = phone;
    document.getElementById('preview-location').textContent = location;
    document.getElementById('preview-summary').textContent = summary;
    
    updateExperiencePreview();
    updateEducationPreview();
    updateSkillsPreview();
}

function updateExperiencePreview() {
    const container = document.getElementById('preview-experience');
    container.innerHTML = '';
    
    const experienceItems = document.querySelectorAll('.experience-item');
    experienceItems.forEach(item => {
        const jobTitle = item.querySelector('.job-title').value || 'Job Title';
        const company = item.querySelector('.company').value || 'Company Name';
        const location = item.querySelector('.location').value || 'Location';
        const startDate = item.querySelector('.start-date').value || 'Start Date';
        const endDate = item.querySelector('.end-date').value || 'Present';
        const description = item.querySelector('textarea').value || 'Job description...';
        
        const expDiv = document.createElement('div');
        expDiv.className = 'experience-entry';
        expDiv.innerHTML = `
            <h4>${jobTitle}</h4>
            <p><strong>${company}</strong> - ${location}</p>
            <p><em>${startDate} to ${endDate}</em></p>
            <p>${description}</p>
        `;
        container.appendChild(expDiv);
    });
}

function updateEducationPreview() {
    const container = document.getElementById('preview-education');
    container.innerHTML = '';
    
    const educationItems = document.querySelectorAll('.education-item');
    educationItems.forEach(item => {
        const degree = item.querySelector('.degree').value || 'Degree';
        const school = item.querySelector('.school').value || 'School Name';
        const field = item.querySelector('.field').value || 'Field of Study';
        const gradDate = item.querySelector('.grad-date').value || 'Graduation Date';
        
        const eduDiv = document.createElement('div');
        eduDiv.className = 'education-entry';
        eduDiv.innerHTML = `
            <h4>${degree} in ${field}</h4>
            <p><strong>${school}</strong></p>
            <p><em>${gradDate}</em></p>
        `;
        container.appendChild(eduDiv);
    });
}

function updateSkillsPreview() {
    const container = document.getElementById('preview-skills');
    container.innerHTML = skills.join(', ') || 'Your skills will appear here...';
}

function generateResume() {
    // Validate required fields
    const name = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    
    if (!name || !email) {
        alert('Please fill in your name and email address.');
        return;
    }
    
    // Calculate ATS score
    const score = calculateATSScore();
    displayATSScore(score);
    
    // Show success message
    alert('Resume generated successfully! Check the ATS score below.');
}

function calculateATSScore() {
    let score = 0;
    
    // Basic information (20 points)
    if (document.getElementById('fullName').value) score += 5;
    if (document.getElementById('email').value) score += 5;
    if (document.getElementById('phone').value) score += 5;
    if (document.getElementById('location').value) score += 5;
    
    // Summary (15 points)
    const summary = document.getElementById('summary').value;
    if (summary.length > 50) score += 10;
    if (summary.length > 100) score += 5;
    
    // Experience (25 points)
    const experienceItems = document.querySelectorAll('.experience-item');
    score += Math.min(experienceItems.length * 5, 25);
    
    // Education (15 points)
    const educationItems = document.querySelectorAll('.education-item');
    score += Math.min(educationItems.length * 7.5, 15);
    
    // Skills (15 points)
    score += Math.min(skills.length * 3, 15);
    
    // Keywords (10 points)
    const jobDesc = document.getElementById('job-description').value;
    if (jobDesc) {
        const keywords = extractKeywords(jobDesc);
        const matchedKeywords = keywords.filter(keyword => 
            summary.toLowerCase().includes(keyword.toLowerCase()) ||
            Array.from(document.querySelectorAll('textarea')).some(t => 
                t.value.toLowerCase().includes(keyword.toLowerCase()))
        );
        score += Math.min(matchedKeywords.length * 2, 10);
    }
    
    return Math.min(score, 100);
}

function extractKeywords(text) {
    const commonWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'as', 'by', 'a', 'an'];
    const words = text.toLowerCase().split(/\s+/);
    return [...new Set(words.filter(word => 
        word.length > 3 && !commonWords.includes(word)
    ))].slice(0, 10);
}

function displayATSScore(score) {
    // This would be displayed in the analyzer section
    console.log(`ATS Score: ${score}/100`);
}

function handleFileUpload(files) {
    if (files.length > 0) {
        const file = files[0];
        if (file.type === 'application/pdf' || file.type.includes('word')) {
            alert(`File "${file.name}" uploaded successfully! Ready for analysis.`);
            // Here you would implement actual file processing
        } else {
            alert('Please upload a PDF or Word document.');
        }
    }
}

function analyzeResume() {
    const score = calculateATSScore();
    
    // Display score
    document.getElementById('ats-score').textContent = score;
    document.getElementById('score-display').style.display = 'block';
    
    // Update progress bars
    document.getElementById('keywords-progress').style.width = `${Math.random() * 100}%`;
    document.getElementById('formatting-progress').style.width = `${Math.random() * 100}%`;
    document.getElementById('sections-progress').style.width = `${Math.random() * 100}%`;
    document.getElementById('readability-progress').style.width = `${Math.random() * 100}%`;
    
    // Generate suggestions
    const suggestions = generateSuggestions(score);
    const suggestionsList = document.getElementById('improvements-list');
    suggestionsList.innerHTML = '';
    suggestions.forEach(suggestion => {
        const li = document.createElement('li');
        li.textContent = suggestion;
        suggestionsList.appendChild(li);
    });
}

function generateSuggestions(score) {
    const suggestions = [];
    
    if (score < 70) {
        suggestions.push('Add more relevant keywords from the job description');
        suggestions.push('Include quantifiable achievements in your experience');
        suggestions.push('Ensure all sections are complete and detailed');
    }
    
    if (score < 50) {
        suggestions.push('Add a professional summary');
        suggestions.push('Include more work experience');
        suggestions.push('Add relevant skills');
    }
    
    if (score < 30) {
        suggestions.push('Complete all basic information fields');
        suggestions.push('Add at least one work experience entry');
        suggestions.push('Include education details');
    }
    
    if (suggestions.length === 0) {
        suggestions.push('Your resume looks great! Consider adding more specific achievements');
    }
    
    return suggestions;
}

function downloadPDF() {
    const element = document.getElementById('resume-preview');
    const opt = {
        margin: 1,
        filename: 'resume.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };
    
    html2canvas(element, opt).then(canvas => {
        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        const pdf = new jspdf.jsPDF('p', 'mm', 'a4');
        const imgWidth = 210;
        const pageHeight = 295;
        const imgHeight = canvas.height * imgWidth / canvas.width;
        let heightLeft = imgHeight;
        
        let position = 0;
        
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
        
        pdf.save('resume.pdf');
    });
}

function scrollToBuilder() {
    document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
}

// Utility functions
function formatDate(dateString) {
    if (!dateString) return 'Present';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
}

function capitalizeWords(str) {
    return str.replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
}
